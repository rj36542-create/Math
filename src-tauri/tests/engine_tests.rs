//! End-to-end engine tests: session builder caps, FSRS-7 transitions, SQLite
//! persistence across reopen, re-queue math and progress overview.

use std::sync::atomic::{AtomicI64, Ordering};
use std::sync::Arc;

use math_mastery_lib::db::Db;
use math_mastery_lib::engine::Clock;
use math_mastery_lib::scheduler::{CardState, MASTERY_STABILITY_DAYS};
use math_mastery_lib::session::{requeue_index, REQUEUE_TURNS, SECONDS_PER_CARD};
use math_mastery_lib::time::{iso_from_unix, SECS_PER_DAY};
use math_mastery_lib::{Engine, EngineError};

const T0: i64 = 1_798_502_400; // 2026-12-29T00:00:00Z

fn boxed_clock(cell: &Arc<AtomicI64>) -> Clock {
    let reader = Arc::clone(cell);
    Box::new(move || reader.load(Ordering::SeqCst))
}

fn engine_at(start: i64) -> (Engine, Arc<AtomicI64>) {
    let cell = Arc::new(AtomicI64::new(start));
    let engine = Engine::in_memory(boxed_clock(&cell)).expect("in-memory engine must start");
    (engine, cell)
}

#[test]
fn ten_minute_duel_serves_24_interleaved_cards_and_caps_match_spec() {
    let (mut engine, _clock) = engine_at(T0);

    let plan = engine.get_daily_session(10, None).expect("10-minute duel");
    assert_eq!(plan.session_id, "rs-1");
    assert_eq!(plan.duration_mins, 10);
    assert_eq!(plan.filter_part, None);
    assert_eq!(plan.started_at, "2026-12-29T00:00:00Z");
    assert_eq!(plan.target_count, 24);
    assert_eq!(plan.cards.len(), 24);
    for (index, card) in plan.cards.iter().enumerate() {
        assert_eq!(card.part, (index % 4) as u8, "card {index} part rotation");
        assert!(!card.is_review);
        assert!(card.due.is_none());
        assert!(!card.topic_id.is_empty());
    }
    // Part 0 has only blitz cards; Parts 1–3 interleave blitz → forge → slicer.
    let blitz = plan.cards.iter().filter(|c| c.game == "blitz").count();
    let forge = plan.cards.iter().filter(|c| c.game == "forge").count();
    let slicer = plan.cards.iter().filter(|c| c.game == "slicer").count();
    assert_eq!((blitz, forge, slicer), (12, 6, 6));
    assert!(
        blitz > 0 && forge > 0 && slicer > 0,
        "all three mini-games appear in one duel"
    );
    let mut ids: Vec<&str> = plan.cards.iter().map(|c| c.card_id.as_str()).collect();
    ids.sort_unstable();
    ids.dedup();
    assert_eq!(ids.len(), 24, "no duplicate cards inside one duel");

    for (duration, expected) in [
        (20, 48),
        (30, 72),
        (60, 144),
        (90, 216),
        (120, 288),
        (150, 360),
        (200, 480),
    ] {
        let next = engine.get_daily_session(duration, None).expect("duel");
        assert_eq!(next.duration_mins, duration as u8);
        assert_eq!(next.target_count, expected);
        assert_eq!(next.cards.len(), expected);
    }
    assert_eq!(
        engine
            .get_daily_session(200, None)
            .expect("duel")
            .session_id,
        "rs-9"
    );

    // Part filter.
    for part in 0..=3_i64 {
        let focused = engine
            .get_daily_session(10, Some(part))
            .expect("focused duel");
        assert_eq!(focused.filter_part, Some(part as u8));
        assert_eq!(focused.cards.len(), 24);
        assert!(focused.cards.iter().all(|c| c.part == part as u8));
    }

    // Invalid inputs are typed errors, not panics.
    assert_eq!(
        engine.get_daily_session(12, None),
        Err(EngineError::InvalidDuration(12))
    );
    assert_eq!(
        engine.get_daily_session(10, Some(4)),
        Err(EngineError::InvalidPart(4))
    );

    // Deterministic queue: same day + filter + duration → same card order.
    let (mut fresh, _) = engine_at(T0);
    let replay = fresh.get_daily_session(10, None).expect("replay duel");
    assert_eq!(replay.cards, plan.cards);

    // A different duration draws a different shuffle.
    let twenty = fresh.get_daily_session(20, None).expect("20-minute duel");
    assert_ne!(twenty.cards[0].card_id, plan.cards[0].card_id);

    // A marathon folder run cycles the deck for the full card count.
    let marathon = fresh
        .get_daily_session(200, Some(0))
        .expect("200-minute tables folder");
    assert_eq!(marathon.cards.len(), 480);
    assert!(marathon.cards.iter().any(|c| c.cycle > 0));
}

#[test]
fn fsrs7_transitions_persist_in_sqlite_across_reopen() {
    let dir = tempfile::tempdir().expect("temp dir");
    let db_path = dir.path().join("math-mastery.sqlite3");
    let cell = Arc::new(AtomicI64::new(T0));
    let mut engine =
        Engine::open_with_clock(&db_path, boxed_clock(&cell)).expect("engine must open");

    let plan = engine.get_daily_session(10, None).expect("duel");
    let card_id = plan.cards[0].card_id.clone();

    // 1) First exposure + hit → FSRS-7 initial Good state.
    let first = engine
        .submit_answer(&card_id, true, 4200)
        .expect("submit hit");
    assert_eq!(first.card_id, card_id);
    assert!(first.is_correct);
    assert_eq!(first.rating, 3);
    assert_eq!(first.requeue_after, None);
    assert_eq!(first.state, "review");
    assert_eq!(first.reps, 1);
    assert_eq!(first.lapses, 0);
    assert!(
        (first.stability - 3.9221).abs() < 1e-3,
        "stability {}",
        first.stability
    );
    assert!(
        (first.difficulty - 3.5307).abs() < 1e-3,
        "difficulty {}",
        first.difficulty
    );
    assert!(
        (first.interval_days - 4.7777).abs() < 1e-2,
        "interval {}",
        first.interval_days
    );
    assert_eq!(first.reviewed_at, "2026-12-29T00:00:00Z");
    assert!(
        first.due.starts_with("2027-01-02T18:39:5"),
        "due {}",
        first.due
    );

    let stored_after_first = engine
        .card_state(&card_id)
        .expect("card state")
        .expect("card row exists");
    assert_eq!(stored_after_first.state, CardState::Review);
    assert_eq!(stored_after_first.reps, 1);
    assert_eq!(stored_after_first.last_review, Some(T0));
    assert_eq!(
        stored_after_first.due,
        Some(T0 + (first.interval_days * SECS_PER_DAY as f64).round() as i64 + 2)
    );
    drop(engine);

    // 2) Reopen the same SQLite file: the card state is intact.
    let mut engine =
        Engine::open_with_clock(&db_path, boxed_clock(&cell)).expect("engine must reopen");
    let reloaded = engine
        .card_state(&card_id)
        .expect("card state")
        .expect("card row survives reopen");
    assert_eq!(reloaded, stored_after_first);

    // 3) Five days later the reviewed card is due and comes first in its part.
    cell.store(T0 + 5 * SECS_PER_DAY, Ordering::SeqCst);
    let review_plan = engine.get_daily_session(10, Some(0)).expect("review duel");
    assert_eq!(review_plan.cards[0].card_id, card_id);
    assert!(review_plan.cards[0].is_review);
    assert!(review_plan.cards[0]
        .due
        .as_deref()
        .is_some_and(|due| due.starts_with("2027-01-02T18:39:5")));
    assert_eq!(
        review_plan
            .cards
            .iter()
            .filter(|c| c.card_id == card_id)
            .count(),
        1
    );

    // 4) Second Good review grows stability and interval.
    let second = engine
        .submit_answer(&card_id, true, 2900)
        .expect("submit hit");
    assert_eq!(second.rating, 3);
    assert_eq!(second.reps, 2);
    assert_eq!(second.state, "review");
    assert!(
        second.stability > first.stability,
        "{} !> {}",
        second.stability,
        first.stability
    );
    assert!(
        second.interval_days > first.interval_days,
        "{} !> {}",
        second.interval_days,
        first.interval_days
    );

    // 5) A miss on a Review card moves it to Relearning: Again, lapses + 1, due in 10 minutes.
    let prev_state = engine
        .card_state(&card_id)
        .expect("card state")
        .expect("card row exists");
    let due_at = prev_state.due.expect("due timestamp");
    cell.store(due_at + 3600, Ordering::SeqCst);
    let lapse_now = due_at + 3600;
    let lapsed = engine
        .submit_answer(&card_id, false, 9100)
        .expect("submit miss");
    assert!(!lapsed.is_correct);
    assert_eq!(lapsed.rating, 1);
    assert_eq!(lapsed.requeue_after, Some(3));
    assert_eq!(lapsed.state, "relearning");
    assert_eq!(lapsed.reps, 3);
    assert_eq!(lapsed.lapses, 1);
    assert!(
        (lapsed.interval_days - 0.0069).abs() < 1e-4,
        "interval {}",
        lapsed.interval_days
    );
    assert_eq!(lapsed.due, iso_from_unix(lapse_now + 600));
    assert_eq!(lapsed.reviewed_at, iso_from_unix(lapse_now));
    assert!(lapsed.stability < prev_state.stability);
    assert!(lapsed.difficulty > prev_state.difficulty);

    let after_lapse = engine
        .card_state(&card_id)
        .expect("card state")
        .expect("card row exists");
    assert_eq!(after_lapse.state, CardState::Relearning);
    assert_eq!(after_lapse.reps, 3);
    assert_eq!(after_lapse.lapses, 1);
    drop(engine);

    // 6) SQLite review log + sessions survived every transition.
    let db = Db::open(&db_path).expect("db reopens");
    assert_eq!(db.review_count().expect("review count"), 3);
    assert_eq!(db.session_count().expect("session count"), 2);
    let history = db.reviews_for_card(&card_id).expect("history");
    let ratings: Vec<i64> = history.iter().map(|r| r.rating).collect();
    assert_eq!(ratings, vec![3, 3, 1]);
    let correct_flags: Vec<bool> = history.iter().map(|r| r.is_correct).collect();
    assert_eq!(correct_flags, vec![true, true, false]);
    assert_eq!(db.schema_version().expect("schema version"), 1);
}

#[test]
fn invalid_answers_are_rejected_without_touching_progress() {
    let (mut engine, _clock) = engine_at(T0);
    assert_eq!(
        engine.submit_answer("not:a-card", true, 100),
        Err(EngineError::UnknownCard("not:a-card".to_string()))
    );
    assert_eq!(
        engine.submit_answer("mul:1x1", true, -1),
        Err(EngineError::InvalidResponseTime(-1))
    );
    assert!(engine.card_state("mul:1x1").expect("state").is_none());
    let overview = engine.get_progress_overview().expect("overview");
    assert_eq!(overview.reviews_today, 0);
    assert_eq!(overview.total_mastered, 0);
}

#[test]
fn three_turn_requeue_math_matches_cover_copy_compare() {
    assert_eq!(REQUEUE_TURNS, 3);
    assert_eq!(SECONDS_PER_CARD, 25);
    // Missed card X in [X, c1, c2, c3, c4] returns after c1, c2, c3 → index 3.
    assert_eq!(requeue_index(10, REQUEUE_TURNS), 3);
    assert_eq!(requeue_index(3, REQUEUE_TURNS), 3);
    // Near the end of the queue the miss is clamped to the tail.
    assert_eq!(requeue_index(2, REQUEUE_TURNS), 2);
    assert_eq!(requeue_index(0, REQUEUE_TURNS), 0);
}

#[test]
fn overview_starts_empty_and_tracks_studied_accuracy_and_streak() {
    let (mut engine, clock) = engine_at(T0);

    let empty = engine.get_progress_overview().expect("overview");
    assert_eq!(empty.total_cards, 663);
    assert_eq!(empty.parts.len(), 4);
    let totals: Vec<usize> = empty.parts.iter().map(|p| p.total).collect();
    assert_eq!(totals, vec![200, 244, 68, 151]);
    let labels: Vec<&str> = empty.parts.iter().map(|p| p.label.as_str()).collect();
    assert_eq!(labels, vec!["Tables 1–20", "Part 1", "Part 2", "Part 3"]);
    assert!(empty
        .parts
        .iter()
        .all(|p| p.studied == 0 && p.mastered == 0 && p.mastery_pct == 0.0));
    assert_eq!(empty.streak_days, 0);
    assert_eq!(empty.reviews_today, 0);
    assert_eq!(empty.correct_today, 0);
    assert_eq!(empty.accuracy_today, 0.0);
    assert_eq!(empty.total_mastered, 0);
    assert_eq!(empty.due_now, 0);
    assert_eq!(empty.generated_at, "2026-12-29T00:00:00Z");

    // Day 0: one hit.
    let plan = engine.get_daily_session(10, None).expect("duel");
    let first_card = plan.cards[0].card_id.clone();
    engine.submit_answer(&first_card, true, 2500).expect("hit");
    let after_one = engine.get_progress_overview().expect("overview");
    assert_eq!(after_one.reviews_today, 1);
    assert_eq!(after_one.correct_today, 1);
    assert_eq!(after_one.accuracy_today, 1.0);
    assert_eq!(after_one.streak_days, 1);
    assert_eq!(after_one.parts[0].studied, 1);
    assert_eq!(after_one.parts[0].mastered, 0);
    assert_eq!(after_one.parts[0].average_stability, 3.92);
    assert_eq!(after_one.due_now, 0);
    assert_eq!(after_one.total_mastered, 0);

    // Day 1: a second hit keeps the streak alive.
    clock.store(T0 + SECS_PER_DAY, Ordering::SeqCst);
    let day_one_plan = engine.get_daily_session(10, Some(1)).expect("part 1 duel");
    let second_card = day_one_plan.cards[0].card_id.clone();
    let day_one = engine.submit_answer(&second_card, true, 3100).expect("hit");
    assert_eq!(day_one.state, "review");
    let after_two = engine.get_progress_overview().expect("overview");
    assert_eq!(after_two.streak_days, 2);
    assert_eq!(after_two.reviews_today, 1);
    assert_eq!(after_two.accuracy_today, 1.0);
    assert_eq!(after_two.parts[1].studied, 1);

    // A missed answer lowers today's accuracy.
    engine
        .submit_answer(&second_card, false, 5000)
        .expect("miss");
    let after_miss = engine.get_progress_overview().expect("overview");
    assert_eq!(after_miss.reviews_today, 2);
    assert_eq!(after_miss.correct_today, 1);
    assert_eq!(after_miss.accuracy_today, 0.5);
    assert_eq!(after_miss.streak_days, 2);

    // Skip two full days, then answer on day 4: streak restarts at 1.
    clock.store(T0 + 4 * SECS_PER_DAY, Ordering::SeqCst);
    let day_four_plan = engine.get_daily_session(10, Some(2)).expect("part 2 duel");
    let third_card = day_four_plan.cards[0].card_id.clone();
    engine.submit_answer(&third_card, true, 2000).expect("hit");
    let after_gap = engine.get_progress_overview().expect("overview");
    assert_eq!(after_gap.streak_days, 1);
    assert_eq!(after_gap.reviews_today, 1);
    assert_eq!(after_gap.accuracy_today, 1.0);
    assert_eq!(after_gap.generated_at, iso_from_unix(T0 + 4 * SECS_PER_DAY));
}

#[test]
fn streak_counts_yesterday_when_today_has_no_reviews_yet() {
    let (mut engine, clock) = engine_at(T0);
    engine.submit_answer("mul:1x1", true, 1500).expect("hit");

    clock.store(T0 + SECS_PER_DAY, Ordering::SeqCst);
    let yesterday_only = engine.get_progress_overview().expect("overview");
    assert_eq!(
        yesterday_only.streak_days, 1,
        "streak survives until the end of the next day"
    );
    assert_eq!(yesterday_only.reviews_today, 0);
    assert_eq!(yesterday_only.accuracy_today, 0.0);

    clock.store(T0 + 2 * SECS_PER_DAY, Ordering::SeqCst);
    let expired = engine.get_progress_overview().expect("overview");
    assert_eq!(expired.streak_days, 0, "two missed days reset the streak");
}

#[test]
fn mastery_needs_21_day_stability_and_is_reported_per_part() {
    let (mut engine, clock) = engine_at(T0);
    let card_id = "mul:1x1";
    let mut good_reviews = 0_u32;
    loop {
        let result = engine
            .submit_answer(card_id, true, 1800)
            .expect("submit hit");
        good_reviews += 1;
        let state = engine.card_state(card_id).expect("state").expect("row");
        if state.state == CardState::Review && state.stability >= MASTERY_STABILITY_DAYS {
            assert!(
                result.stability >= 21.0,
                "result {} vs stored {}",
                result.stability,
                state.stability
            );
            break;
        }
        assert!(
            good_reviews < 15,
            "stability should pass 21 days within 15 good reviews"
        );
        clock.store(state.due.expect("due timestamp"), Ordering::SeqCst);
    }
    assert!(
        good_reviews >= 3,
        "mastery must not be granted on a single exposure"
    );

    let overview = engine.get_progress_overview().expect("overview");
    assert_eq!(overview.total_mastered, 1);
    assert_eq!(overview.parts[0].mastered, 1);
    assert_eq!(overview.parts[0].studied, 1);
    assert_eq!(
        overview.parts[0].mastery_pct, 0.5,
        "1 of 200 Part 0 cards = 0.5%"
    );
    assert_eq!(overview.parts[1].mastered, 0);
    assert_eq!(overview.due_now, 0);
    assert_eq!(overview.reviews_today, 1);
}

#[test]
fn sqlite_migration_is_idempotent_on_reopen() {
    let dir = tempfile::tempdir().expect("temp dir");
    let db_path = dir.path().join("migration.sqlite3");
    {
        let db = Db::open(&db_path).expect("first open");
        assert_eq!(db.schema_version().expect("version"), 1);
    }
    {
        let db = Db::open(&db_path).expect("second open");
        assert_eq!(db.schema_version().expect("version"), 1);
        assert_eq!(db.review_count().expect("reviews"), 0);
        assert_eq!(db.session_count().expect("sessions"), 0);
        assert!(db.active_days().expect("active days").is_empty());
    }
}
