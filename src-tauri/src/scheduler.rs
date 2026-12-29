//! FSRS-7 scheduling wrapper around the upstream `fsrs` 7.0.0 crate.
//!
//! Only the two ratings used by the app are scheduled: `Again` (a miss) and
//! `Good` (a correct recall). Parameters stay at the published FSRS-7
//! defaults (`DEFAULT_PARAMETERS`) with a 0.90 desired retention.

use fsrs::{MemoryState, DEFAULT_PARAMETERS, FSRS};
use serde::{Deserialize, Serialize};

use crate::error::{EngineError, EngineResult};
use crate::time::SECS_PER_DAY;

/// Desired retention passed to FSRS for every review.
pub const DESIRED_RETENTION: f32 = 0.9;
/// A missed card comes back for its Cover-Copy-Compare re-queue after 10 minutes.
pub const AGAIN_MINIMUM_SECS: i64 = 10 * 60;
/// A card counts as mastered when it is in Review with stability of at least 21 days.
pub const MASTERY_STABILITY_DAYS: f64 = 21.0;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum CardState {
    New,
    Learning,
    Review,
    Relearning,
}

impl CardState {
    pub const fn code(self) -> i64 {
        match self {
            Self::New => 0,
            Self::Learning => 1,
            Self::Review => 2,
            Self::Relearning => 3,
        }
    }

    pub const fn from_code(code: i64) -> Option<Self> {
        match code {
            0 => Some(Self::New),
            1 => Some(Self::Learning),
            2 => Some(Self::Review),
            3 => Some(Self::Relearning),
            _ => None,
        }
    }

    pub const fn as_str(self) -> &'static str {
        match self {
            Self::New => "new",
            Self::Learning => "learning",
            Self::Review => "review",
            Self::Relearning => "relearning",
        }
    }

    pub const fn is_mastered(self, stability: f64) -> bool {
        matches!(self, Self::Review) && stability >= MASTERY_STABILITY_DAYS
    }
}

/// Persisted FSRS state for one card.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct StoredSchedule {
    pub stability: f64,
    pub difficulty: f64,
    pub stability_fast: f64,
    pub state: CardState,
    pub reps: i64,
    pub lapses: i64,
    pub last_review: Option<i64>,
    pub due: Option<i64>,
}

/// Result of scheduling one answer.
#[derive(Debug, Clone, PartialEq)]
pub struct Scheduled {
    pub state: CardState,
    pub stability: f64,
    pub stability_fast: f64,
    pub difficulty: f64,
    pub interval_days: f64,
    pub due_unix: i64,
    /// FSRS rating sent to the scheduler: 1 = Again, 3 = Good.
    pub rating: u8,
    pub reps: i64,
    pub lapses: i64,
}

fn scheduler_error(error: impl std::fmt::Display) -> EngineError {
    EngineError::Scheduler(error.to_string())
}

/// Builds the FSRS-7 model with the published default parameters.
pub fn fsrs_model() -> EngineResult<FSRS> {
    FSRS::new(&DEFAULT_PARAMETERS).map_err(scheduler_error)
}

/// Schedules one review with FSRS-7.
///
/// * First exposure + miss → `Again` (initial FSRS-7 again state, due in 10 minutes).
/// * First exposure + hit → `Good` (initial FSRS-7 good state, ~4.78 day interval).
/// * Later reviews use elapsed whole days since the previous review.
/// * A miss on a card in Review moves it to Relearning and increments lapses.
pub fn schedule(
    prev: Option<&StoredSchedule>,
    is_correct: bool,
    now_unix: i64,
) -> EngineResult<Scheduled> {
    let model = fsrs_model()?;
    let prev_state = prev.map_or(CardState::New, |p| p.state);
    let prev_reps = prev.map_or(0, |p| p.reps);
    let prev_lapses = prev.map_or(0, |p| p.lapses);

    let current_memory = match prev {
        Some(p) if p.reps > 0 => Some(MemoryState {
            stability: p.stability as f32,
            difficulty: p.difficulty as f32,
            stability_fast: if p.stability_fast > 0.0 {
                p.stability_fast as f32
            } else {
                p.stability as f32
            },
        }),
        _ => None,
    };
    let elapsed_days: u32 = match prev {
        Some(p) if p.reps > 0 => match p.last_review {
            Some(last) => (now_unix.saturating_sub(last).max(0) / SECS_PER_DAY) as u32,
            None => 0,
        },
        _ => 0,
    };

    let next = model
        .next_states(current_memory, DESIRED_RETENTION, elapsed_days)
        .map_err(scheduler_error)?;
    let item = if is_correct { next.good } else { next.again };

    let stability = f64::from(item.memory.stability.max(0.01));
    let stability_fast = f64::from(item.memory.stability_fast.max(0.01));
    let difficulty = f64::from(item.memory.difficulty);

    let (interval_days, due_unix) = if is_correct {
        let days = f64::from(item.interval).max(1.0);
        let offset = (days * SECS_PER_DAY as f64).round() as i64;
        (days, now_unix.saturating_add(offset))
    } else {
        let days = AGAIN_MINIMUM_SECS as f64 / SECS_PER_DAY as f64;
        (days, now_unix.saturating_add(AGAIN_MINIMUM_SECS))
    };

    let (state, lapsed_now) = if is_correct {
        (CardState::Review, false)
    } else {
        match prev_state {
            // A miss on a Review card is a lapse; further misses stay in Relearning.
            CardState::Review => (CardState::Relearning, true),
            CardState::Relearning => (CardState::Relearning, false),
            CardState::New | CardState::Learning => (CardState::Learning, false),
        }
    };

    Ok(Scheduled {
        state,
        stability,
        stability_fast,
        difficulty,
        interval_days,
        due_unix,
        rating: if is_correct { 3 } else { 1 },
        reps: prev_reps + 1,
        lapses: prev_lapses + i64::from(lapsed_now),
    })
}

/// Current FSRS-7 retrievability probability for a stored card.
pub fn retrievability(prev: &StoredSchedule, now_unix: i64) -> EngineResult<f64> {
    let model = fsrs_model()?;
    let elapsed_days = match prev.last_review {
        Some(last) => now_unix.saturating_sub(last).max(0) as f32 / SECS_PER_DAY as f32,
        None => 0.0,
    };
    let memory = MemoryState {
        stability: prev.stability as f32,
        difficulty: prev.difficulty as f32,
        stability_fast: if prev.stability_fast > 0.0 {
            prev.stability_fast as f32
        } else {
            prev.stability as f32
        },
    };
    Ok(f64::from(
        model.current_retrievability(memory, elapsed_days),
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    const T0: i64 = 1_798_502_400; // 2026-12-29T00:00:00Z

    #[test]
    fn first_good_review_uses_fsrs7_initial_values() {
        let scheduled = schedule(None, true, T0).expect("schedule must work");
        assert_eq!(scheduled.state, CardState::Review);
        assert_eq!(scheduled.rating, 3);
        assert_eq!(scheduled.reps, 1);
        assert_eq!(scheduled.lapses, 0);
        // Published FSRS-7 initial Good values: S = 3.9221, D = 3.5307, interval ≈ 4.7777 d.
        assert!(
            (scheduled.stability - 3.9221).abs() < 1e-3,
            "stability {}",
            scheduled.stability
        );
        assert!(
            (scheduled.difficulty - 3.5307).abs() < 1e-3,
            "difficulty {}",
            scheduled.difficulty
        );
        assert!(
            (scheduled.interval_days - 4.7777).abs() < 1e-2,
            "interval {}",
            scheduled.interval_days
        );
        assert_eq!(
            scheduled.due_unix,
            T0 + (scheduled.interval_days * SECS_PER_DAY as f64).round() as i64
        );
        let again = schedule(None, false, T0).expect("schedule must work");
        assert_eq!(again.state, CardState::Learning);
        assert_eq!(again.rating, 1);
        // Published FSRS-7 initial Again values: S = 0.1104, D = 6.1686.
        assert!(
            (again.stability - 0.1104).abs() < 1e-3,
            "stability {}",
            again.stability
        );
        assert!(
            (again.difficulty - 6.1686).abs() < 1e-3,
            "difficulty {}",
            again.difficulty
        );
    }

    #[test]
    fn miss_on_review_card_moves_to_relearning_and_due_in_ten_minutes() {
        let first = schedule(None, true, T0).expect("schedule must work");
        let prev = StoredSchedule {
            stability: first.stability,
            difficulty: first.difficulty,
            stability_fast: first.stability_fast,
            state: first.state,
            reps: first.reps,
            lapses: first.lapses,
            last_review: Some(T0),
            due: Some(first.due_unix),
        };
        let now = T0 + 5 * SECS_PER_DAY;
        let lapsed = schedule(Some(&prev), false, now).expect("schedule must work");
        assert_eq!(lapsed.state, CardState::Relearning);
        assert_eq!(lapsed.lapses, 1);
        assert_eq!(lapsed.reps, 2);
        assert_eq!(lapsed.due_unix - now, AGAIN_MINIMUM_SECS);
        assert!(
            lapsed.stability < prev.stability,
            "a lapse must reduce stability"
        );
        assert!(
            lapsed.difficulty > prev.difficulty,
            "a lapse must raise difficulty"
        );

        // A second miss while already relearning does not count as another review lapse.
        let prev2 = StoredSchedule {
            stability: lapsed.stability,
            difficulty: lapsed.difficulty,
            stability_fast: lapsed.stability_fast,
            state: lapsed.state,
            reps: lapsed.reps,
            lapses: lapsed.lapses,
            last_review: Some(now),
            due: Some(lapsed.due_unix),
        };
        let lapsed_again = schedule(Some(&prev2), false, now + 60).expect("schedule must work");
        assert_eq!(lapsed_again.state, CardState::Relearning);
        assert_eq!(lapsed_again.lapses, 1);
    }

    #[test]
    fn successive_good_reviews_grow_stability_and_interval() {
        let first = schedule(None, true, T0).expect("schedule must work");
        let mut prev = StoredSchedule {
            stability: first.stability,
            difficulty: first.difficulty,
            stability_fast: first.stability_fast,
            state: first.state,
            reps: first.reps,
            lapses: first.lapses,
            last_review: Some(T0),
            due: Some(first.due_unix),
        };
        let mut now = T0;
        let mut last_interval = first.interval_days;
        for _ in 0..6 {
            now = now.max(prev.due.unwrap_or(now)); // review when due
            let next = schedule(Some(&prev), true, now).expect("schedule must work");
            assert!(
                next.stability > prev.stability,
                "stability must grow on Good"
            );
            assert!(
                next.interval_days > last_interval,
                "interval must grow: {} -> {}",
                last_interval,
                next.interval_days
            );
            assert_eq!(next.state, CardState::Review);
            last_interval = next.interval_days;
            prev = StoredSchedule {
                stability: next.stability,
                difficulty: next.difficulty,
                stability_fast: next.stability_fast,
                state: next.state,
                reps: next.reps,
                lapses: next.lapses,
                last_review: Some(now),
                due: Some(next.due_unix),
            };
        }
        assert!(prev.reps == 7);
    }

    #[test]
    fn scheduling_is_deterministic_and_retrievability_decays() {
        let a = schedule(None, true, T0).expect("schedule must work");
        let b = schedule(None, true, T0).expect("schedule must work");
        assert_eq!(a, b);
        let stored = StoredSchedule {
            stability: a.stability,
            difficulty: a.difficulty,
            stability_fast: a.stability_fast,
            state: a.state,
            reps: a.reps,
            lapses: a.lapses,
            last_review: Some(T0),
            due: Some(a.due_unix),
        };
        let r0 = retrievability(&stored, T0).expect("retrievability must work");
        let r5 = retrievability(&stored, T0 + 5 * SECS_PER_DAY).expect("retrievability must work");
        assert!((r0 - 1.0).abs() < 1e-4, "R(0) should be ~1, got {r0}");
        assert!(
            r5 < r0 && r5 > 0.0,
            "retrievability must decay: {r0} → {r5}"
        );
    }

    #[test]
    fn mastery_requires_review_state_and_21_day_stability() {
        assert!(CardState::Review.is_mastered(21.0));
        assert!(CardState::Review.is_mastered(40.0));
        assert!(!CardState::Review.is_mastered(20.99));
        assert!(!CardState::Learning.is_mastered(40.0));
        assert!(!CardState::Relearning.is_mastered(40.0));
        assert!(!CardState::New.is_mastered(40.0));
        assert_eq!(CardState::from_code(2), Some(CardState::Review));
        assert_eq!(CardState::from_code(9), None);
    }
}
