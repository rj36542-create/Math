//! Deterministic session builder: duration caps, interleaving and re-queue math.

use std::collections::{HashMap, VecDeque};

use serde::{Deserialize, Serialize};

use crate::catalog::{Catalog, CatalogEntry};
use crate::error::{EngineError, EngineResult};
use crate::scheduler::StoredSchedule;
use crate::time::{day_number, iso_from_unix};

/// Durations offered by the Daily Paper Duel poster, in minutes (up to a 200-minute marathon).
pub const ALLOWED_DURATIONS: [i64; 8] = [10, 20, 30, 60, 90, 120, 150, 200];
/// Seconds of study time budgeted per card.
pub const SECONDS_PER_CARD: usize = 25;
/// On a miss, the card returns after this many other turns (Cover-Copy-Compare).
pub const REQUEUE_TURNS: usize = 3;

/// One card scheduled into a session.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlannedCard {
    pub card_id: String,
    pub part: u8,
    pub game: String,
    pub topic_id: String,
    pub is_review: bool,
    /// ISO-8601 due time for reviewed cards; `None` for never-seen cards.
    pub due: Option<String>,
    /// Deck pass: 0 = first pass, 1+ = cycled repeat with fresh procedural variation.
    pub cycle: u32,
}

/// Response of `get_daily_session`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionPlan {
    pub session_id: String,
    pub duration_mins: u8,
    pub filter_part: Option<u8>,
    pub started_at: String,
    pub target_count: usize,
    pub cards: Vec<PlannedCard>,
}

/// Validates a duration in minutes and returns it as `u8`.
pub fn validate_duration(duration_mins: i64) -> EngineResult<u8> {
    if ALLOWED_DURATIONS.contains(&duration_mins) {
        u8::try_from(duration_mins).map_err(|_| EngineError::InvalidDuration(duration_mins))
    } else {
        Err(EngineError::InvalidDuration(duration_mins))
    }
}

/// Validates an optional part filter (0–3 or none).
pub fn validate_filter_part(filter_part: Option<i64>) -> EngineResult<Option<u8>> {
    match filter_part {
        None => Ok(None),
        Some(part) if (0..=3).contains(&part) => u8::try_from(part)
            .map(Some)
            .map_err(|_| EngineError::InvalidPart(part)),
        Some(part) => Err(EngineError::InvalidPart(part)),
    }
}

/// Number of cards in a session: 24 / 36 / 48 / 72 at 25 seconds per card.
pub fn target_count(duration_mins: u8) -> usize {
    (usize::from(duration_mins) * 60) / SECONDS_PER_CARD
}

/// Position (0-based from the front of the remaining queue) of a re-queued miss.
/// Clamped to the end of the remaining queue when fewer cards are left.
pub const fn requeue_index(remaining_len: usize, turns: usize) -> usize {
    if turns < remaining_len {
        turns
    } else {
        remaining_len
    }
}

/// Deterministic 64-bit FNV-1a seed mixing (same shape as the browser fallback).
fn hash_seed(values: &[u64]) -> u64 {
    let mut hash: u64 = 2_166_136_261;
    for value in values {
        hash ^= *value;
        hash = hash.wrapping_mul(16_777_619);
        hash ^= hash >> 13;
    }
    hash
}

/// Small deterministic SplitMix64 generator so identical inputs yield identical queues.
struct Rng {
    state: u64,
}

impl Rng {
    fn new(seed: u64) -> Self {
        Self { state: seed }
    }

    fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    fn next_f64(&mut self) -> f64 {
        const SCALE: f64 = 1.0 / ((1_u64 << 53) as f64);
        (self.next_u64() >> 11) as f64 * SCALE
    }
}

fn shuffle<T>(items: &mut [T], rng: &mut Rng) {
    for i in (1..items.len()).rev() {
        let bound = i + 1;
        let j = ((rng.next_f64() * bound as f64) as usize).min(i);
        items.swap(i, j);
    }
}

fn game_bucket(game: &str) -> usize {
    match game {
        "blitz" => 0,
        "forge" => 1,
        _ => 2,
    }
}

/// Round-robin blitz → forge → slicer so every run mixes all three mini-games.
fn interleave_by_game<'a>(cards: &[&'a CatalogEntry]) -> Vec<&'a CatalogEntry> {
    let mut queues: [VecDeque<&'a CatalogEntry>; 3] =
        [VecDeque::new(), VecDeque::new(), VecDeque::new()];
    for card in cards {
        queues[game_bucket(&card.game)].push_back(*card);
    }
    let mut out = Vec::with_capacity(cards.len());
    loop {
        let mut added = false;
        for queue in &mut queues {
            if let Some(card) = queue.pop_front() {
                out.push(card);
                added = true;
            }
        }
        if !added {
            break;
        }
    }
    out
}

fn to_planned(entry: &CatalogEntry, progress: &HashMap<String, StoredSchedule>) -> PlannedCard {
    let record = progress.get(&entry.id);
    let is_review = record.is_some_and(|r| r.reps > 0);
    PlannedCard {
        card_id: entry.id.clone(),
        part: entry.part,
        game: entry.game.clone(),
        topic_id: entry.topic_id.clone(),
        is_review,
        due: if is_review {
            record.and_then(|r| r.due).map(iso_from_unix)
        } else {
            None
        },
        cycle: 0,
    }
}

/// One pass over every unique card of a part: due reviews first, alternating
/// with fill (unseen cards shuffled + game-interleaved, then future-scheduled).
fn round_candidates<'a>(
    entries: &[&'a CatalogEntry],
    progress: &HashMap<String, StoredSchedule>,
    now_unix: i64,
    rng: &mut Rng,
) -> Vec<&'a CatalogEntry> {
    let order_of = |card: &CatalogEntry| -> usize {
        entries
            .iter()
            .position(|candidate| candidate.id == card.id)
            .unwrap_or(usize::MAX)
    };
    let due_of = |card: &CatalogEntry| -> i64 {
        progress
            .get(&card.id)
            .and_then(|record| record.due)
            .unwrap_or(i64::MAX)
    };

    let mut due: Vec<&CatalogEntry> = Vec::new();
    let mut fresh: Vec<&CatalogEntry> = Vec::new();
    let mut future: Vec<&CatalogEntry> = Vec::new();
    for &entry in entries {
        match progress.get(&entry.id) {
            Some(record) if record.reps > 0 => match record.due {
                Some(due_at) if due_at <= now_unix => due.push(entry),
                _ => future.push(entry),
            },
            _ => fresh.push(entry),
        }
    }

    due.sort_by(|a, b| {
        due_of(a)
            .cmp(&due_of(b))
            .then_with(|| order_of(a).cmp(&order_of(b)))
    });
    future.sort_by(|a, b| {
        due_of(a)
            .cmp(&due_of(b))
            .then_with(|| order_of(a).cmp(&order_of(b)))
    });
    shuffle(&mut fresh, rng);
    let mut fill = interleave_by_game(&fresh);
    fill.extend(future);

    let mut ordered: Vec<&CatalogEntry> = Vec::with_capacity(entries.len());
    let mut due_iter = due.into_iter();
    let mut fill_iter = fill.into_iter();
    loop {
        let mut pushed = false;
        if let Some(card) = due_iter.next() {
            ordered.push(card);
            pushed = true;
        }
        if let Some(card) = fill_iter.next() {
            ordered.push(card);
            pushed = true;
        }
        if !pushed {
            break;
        }
    }
    ordered
}

/// Fill a part quota. If the request needs more cards than the deck holds, pass
/// over the deck again with a fresh shuffle and tag each later pass with its
/// cycle number so the player can vary procedural operands.
fn select_part_cards(
    catalog: &Catalog,
    progress: &HashMap<String, StoredSchedule>,
    part: u8,
    quota: usize,
    now_unix: i64,
    rng: &mut Rng,
) -> Vec<PlannedCard> {
    let entries = catalog.by_part(part);
    let mut ordered: Vec<PlannedCard> = Vec::with_capacity(quota);
    let mut cycle: u32 = 0;
    while ordered.len() < quota && cycle < 64 {
        let round = round_candidates(&entries, progress, now_unix, rng);
        for entry in round {
            if ordered.len() >= quota {
                break;
            }
            let mut planned = to_planned(entry, progress);
            planned.cycle = cycle;
            ordered.push(planned);
        }
        cycle += 1;
    }
    ordered
}

/// Everything the deterministic session builder needs.
pub struct SelectionInput<'a> {
    pub catalog: &'a Catalog,
    pub progress: &'a HashMap<String, StoredSchedule>,
    pub duration_mins: i64,
    pub filter_part: Option<i64>,
    pub now_unix: i64,
    pub session_id: String,
}

/// Builds the interleaved plan for one session. The seed depends only on the UTC
/// day, part filter and duration, so the same day always draws the same queue.
pub fn build_session_plan(input: SelectionInput<'_>) -> EngineResult<SessionPlan> {
    let duration = validate_duration(input.duration_mins)?;
    let filter = validate_filter_part(input.filter_part)?;
    let target = target_count(duration);
    let allowed_parts: Vec<u8> = match filter {
        Some(part) => vec![part],
        None => vec![0, 1, 2, 3],
    };

    let filter_code = filter.map_or(9_u64, u64::from);
    let seed = hash_seed(&[
        day_number(input.now_unix) as u64,
        filter_code,
        u64::from(duration),
        0x51ED,
    ]);
    let mut rng = Rng::new(seed);

    let mut per_part: Vec<Vec<PlannedCard>> = Vec::with_capacity(allowed_parts.len());
    for part in &allowed_parts {
        per_part.push(select_part_cards(
            input.catalog,
            input.progress,
            *part,
            target,
            input.now_unix,
            &mut rng,
        ));
    }

    // Round-robin merge across parts so one run truly interleaves Parts 0–3.
    let max_len = per_part.iter().map(Vec::len).max().unwrap_or(0);
    let mut planned: Vec<PlannedCard> = Vec::with_capacity(target);
    for index in 0..max_len {
        for list in &per_part {
            if let Some(card) = list.get(index) {
                planned.push(card.clone());
            }
        }
    }
    planned.truncate(target);

    Ok(SessionPlan {
        session_id: input.session_id,
        duration_mins: duration,
        filter_part: filter,
        started_at: iso_from_unix(input.now_unix),
        target_count: target,
        cards: planned,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::scheduler::{schedule, CardState};

    fn empty_progress() -> HashMap<String, StoredSchedule> {
        HashMap::new()
    }

    fn plan_for(
        duration: i64,
        filter: Option<i64>,
        progress: &HashMap<String, StoredSchedule>,
    ) -> SessionPlan {
        let catalog = Catalog::load().expect("catalog");
        build_session_plan(SelectionInput {
            catalog: &catalog,
            progress,
            duration_mins: duration,
            filter_part: filter,
            now_unix: 1_798_502_400,
            session_id: "rs-1".to_string(),
        })
        .expect("plan")
    }

    #[test]
    fn duration_caps_match_the_spec() {
        let expected = [
            (10, 24),
            (20, 48),
            (30, 72),
            (60, 144),
            (90, 216),
            (120, 288),
            (150, 360),
            (200, 480),
        ];
        for (duration, count) in expected {
            assert_eq!(target_count(duration), count);
            let plan = plan_for(i64::from(duration), None, &empty_progress());
            assert_eq!(plan.target_count, count);
            assert_eq!(plan.cards.len(), count);
            assert_eq!(plan.duration_mins, duration);
        }
        assert_eq!(validate_duration(15), Err(EngineError::InvalidDuration(15)));
        assert_eq!(validate_duration(12), Err(EngineError::InvalidDuration(12)));
        assert_eq!(validate_duration(-5), Err(EngineError::InvalidDuration(-5)));
    }

    #[test]
    fn marathon_folders_cycle_the_deck_for_the_full_card_count() {
        // Part 0 holds 200 unique cards; a 200-minute folder run needs 480.
        let plan = plan_for(200, Some(0), &empty_progress());
        assert_eq!(plan.cards.len(), 480);
        let first_pass: Vec<&str> = plan
            .cards
            .iter()
            .filter(|c| c.cycle == 0)
            .map(|c| c.card_id.as_str())
            .collect();
        assert_eq!(first_pass.len(), 200);
        let first_unique: std::collections::HashSet<&str> = first_pass.iter().copied().collect();
        assert_eq!(first_unique.len(), 200, "cycle 0 has no duplicate cards");
        assert!(plan.cards.iter().any(|c| c.cycle == 1));
        assert!(plan.cards.iter().any(|c| c.cycle == 2));
        for cycle in 0..=2_u32 {
            let mut ids: Vec<&str> = plan
                .cards
                .iter()
                .filter(|c| c.cycle == cycle)
                .map(|c| c.card_id.as_str())
                .collect();
            let total = ids.len();
            ids.sort_unstable();
            ids.dedup();
            assert_eq!(ids.len(), total, "no duplicates inside cycle {cycle}");
        }
    }

    #[test]
    fn part_filter_is_validated_and_respected() {
        assert_eq!(validate_filter_part(Some(0)), Ok(Some(0)));
        assert_eq!(validate_filter_part(None), Ok(None));
        assert_eq!(
            validate_filter_part(Some(4)),
            Err(EngineError::InvalidPart(4))
        );
        assert_eq!(
            validate_filter_part(Some(-1)),
            Err(EngineError::InvalidPart(-1))
        );

        for part in 0..=3_u8 {
            let plan = plan_for(10, Some(i64::from(part)), &empty_progress());
            assert_eq!(plan.filter_part, Some(part));
            assert_eq!(plan.cards.len(), 24);
            assert!(plan.cards.iter().all(|c| c.part == part));
            assert!(plan.cards.iter().all(|c| !c.is_review && c.due.is_none()));
        }
    }

    #[test]
    fn ten_minute_duel_interleaves_parts_and_games() {
        let plan = plan_for(10, None, &empty_progress());
        assert_eq!(plan.cards.len(), 24);
        assert_eq!(plan.session_id, "rs-1");
        assert_eq!(plan.started_at, "2026-12-29T00:00:00Z");

        // Interleaved Parts 0–3: six cards per part, rotating in order.
        for (index, card) in plan.cards.iter().enumerate() {
            assert_eq!(
                card.part,
                (index % 4) as u8,
                "card {index} part {}",
                card.part
            );
        }
        // Part 0 is 100% Paper Stamp Blitz (6 cards). Parts 1–3 each contribute
        // 2 blitz + 2 forge + 2 slicer through the per-part game interleaving.
        let blitz = plan.cards.iter().filter(|c| c.game == "blitz").count();
        let forge = plan.cards.iter().filter(|c| c.game == "forge").count();
        let slicer = plan.cards.iter().filter(|c| c.game == "slicer").count();
        assert_eq!((blitz, forge, slicer), (12, 6, 6));

        // No duplicate cards inside one plan.
        let mut ids: Vec<&str> = plan.cards.iter().map(|c| c.card_id.as_str()).collect();
        ids.sort_unstable();
        let total = ids.len();
        ids.dedup();
        assert_eq!(ids.len(), total);
    }

    #[test]
    fn same_day_same_filter_same_duration_is_deterministic() {
        let a = plan_for(10, None, &empty_progress());
        let b = plan_for(10, None, &empty_progress());
        assert_eq!(a.cards, b.cards);
        let c = plan_for(20, None, &empty_progress());
        assert_ne!(a.cards[0].card_id, c.cards[0].card_id);
    }

    #[test]
    fn due_reviews_come_first_alternating_with_fill() {
        let now = 1_798_502_400_i64;
        let due_card = plan_for(10, Some(0), &empty_progress()).cards[3]
            .card_id
            .clone();
        let scheduled = schedule(None, true, now - 6 * 86_400).expect("schedule");
        let mut progress = HashMap::new();
        progress.insert(
            due_card.clone(),
            StoredSchedule {
                stability: scheduled.stability,
                difficulty: scheduled.difficulty,
                stability_fast: scheduled.stability_fast,
                state: CardState::Review,
                reps: 1,
                lapses: 0,
                last_review: Some(now - 6 * 86_400),
                due: Some(now - 100),
            },
        );
        let plan = plan_for(10, Some(0), &progress);
        assert_eq!(plan.cards[0].card_id, due_card);
        assert!(plan.cards[0].is_review);
        assert_eq!(plan.cards[0].due.as_deref(), Some("2026-12-28T23:58:20Z"));
        // No duplicate of the due card in the remaining slots.
        assert_eq!(
            plan.cards.iter().filter(|c| c.card_id == due_card).count(),
            1
        );
    }

    #[test]
    fn requeue_index_places_miss_after_three_other_turns() {
        assert_eq!(requeue_index(10, REQUEUE_TURNS), 3);
        assert_eq!(requeue_index(3, REQUEUE_TURNS), 3);
        assert_eq!(requeue_index(2, REQUEUE_TURNS), 2);
        assert_eq!(requeue_index(0, REQUEUE_TURNS), 0);
    }
}
