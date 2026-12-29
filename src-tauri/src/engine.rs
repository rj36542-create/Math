//! Engine facade: owns the catalog, SQLite store and clock, and exposes the
//! three commands used by the frontend.

use std::collections::HashSet;
use std::path::Path;

use serde::{Deserialize, Serialize};

use crate::catalog::Catalog;
use crate::db::Db;
use crate::error::{EngineError, EngineResult};
use crate::scheduler::{self, StoredSchedule};
use crate::session::{self, SelectionInput, SessionPlan};
use crate::time::{current_unix, day_key, day_number, iso_from_unix, SECS_PER_DAY};

pub const PART_LABELS: [&str; 4] = ["Tables 1–20", "Part 1", "Part 2", "Part 3"];
/// Tauri/browser payload for `submit_answer`.
pub const REQUEUE_AFTER_MISS: u32 = session::REQUEUE_TURNS as u32;

/// Injectable clock (Unix seconds) so tests can travel across days.
pub type Clock = Box<dyn Fn() -> i64 + Send + Sync>;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnswerResult {
    pub card_id: String,
    pub is_correct: bool,
    /// FSRS rating used: 1 = Again (miss), 3 = Good (hit).
    pub rating: u8,
    /// 3 on a miss (Cover-Copy-Compare re-queue), `None` on a hit.
    pub requeue_after: Option<u32>,
    pub state: String,
    pub stability: f64,
    pub difficulty: f64,
    pub interval_days: f64,
    pub due: String,
    pub reps: i64,
    pub lapses: i64,
    pub reviewed_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PartProgress {
    pub part: u8,
    pub label: String,
    pub total: usize,
    pub studied: usize,
    pub mastered: usize,
    pub due: usize,
    pub mastery_pct: f64,
    pub average_stability: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProgressOverview {
    pub parts: Vec<PartProgress>,
    pub streak_days: u32,
    pub reviews_today: i64,
    pub correct_today: i64,
    /// 0..1 accuracy for today's answers (0 when there are no reviews yet).
    pub accuracy_today: f64,
    pub total_cards: usize,
    pub total_mastered: usize,
    pub due_now: usize,
    pub generated_at: String,
}

fn round_to(value: f64, decimals: i32) -> f64 {
    let factor = 10_f64.powi(decimals);
    (value * factor).round() / factor
}

fn round4(value: f64) -> f64 {
    round_to(value, 4)
}

fn round2(value: f64) -> f64 {
    round_to(value, 2)
}

pub struct Engine {
    catalog: Catalog,
    db: Db,
    clock: Clock,
}

impl Engine {
    /// Opens (or creates) a SQLite database file with the embedded catalog and the system clock.
    pub fn open(path: &Path) -> EngineResult<Self> {
        Self::open_with_clock(path, Box::new(current_unix))
    }

    /// Same as [`Engine::open`] with an injectable clock.
    pub fn open_with_clock(path: &Path, clock: Clock) -> EngineResult<Self> {
        let db = Db::open(path)?;
        let catalog = Catalog::load()?;
        Ok(Self { catalog, db, clock })
    }

    /// In-memory engine (tests and throwaway sessions).
    pub fn in_memory(clock: Clock) -> EngineResult<Self> {
        let db = Db::open_in_memory()?;
        let catalog = Catalog::load()?;
        Ok(Self { catalog, db, clock })
    }

    pub fn from_parts(db: Db, catalog: Catalog, clock: Clock) -> Self {
        Self { catalog, db, clock }
    }

    pub fn catalog(&self) -> &Catalog {
        &self.catalog
    }

    fn now(&self) -> i64 {
        (self.clock)()
    }

    /// `get_daily_session(duration_mins, filter_part)`
    pub fn get_daily_session(
        &mut self,
        duration_mins: i64,
        filter_part: Option<i64>,
    ) -> EngineResult<SessionPlan> {
        let duration = session::validate_duration(duration_mins)?;
        let filter = session::validate_filter_part(filter_part)?;
        let now = self.now();
        let target = session::target_count(duration);
        let session_number = self.db.create_session(duration, filter, now, target)?;
        let progress = self.db.load_all_cards()?;
        session::build_session_plan(SelectionInput {
            catalog: &self.catalog,
            progress: &progress,
            duration_mins,
            filter_part,
            now_unix: now,
            session_id: format!("rs-{session_number}"),
        })
    }

    /// `submit_answer(card_id, is_correct, response_ms)`
    pub fn submit_answer(
        &mut self,
        card_id: &str,
        is_correct: bool,
        response_ms: i64,
    ) -> EngineResult<AnswerResult> {
        if !self.catalog.contains(card_id) {
            return Err(EngineError::UnknownCard(card_id.to_string()));
        }
        if response_ms < 0 {
            return Err(EngineError::InvalidResponseTime(response_ms));
        }
        let now = self.now();
        let prev = self.db.load_card(card_id)?;
        let scheduled = scheduler::schedule(prev.as_ref(), is_correct, now)?;
        self.db
            .record_review(card_id, &scheduled, is_correct, response_ms, now)?;

        Ok(AnswerResult {
            card_id: card_id.to_string(),
            is_correct,
            rating: scheduled.rating,
            requeue_after: if is_correct {
                None
            } else {
                Some(REQUEUE_AFTER_MISS)
            },
            state: scheduled.state.as_str().to_string(),
            stability: round4(scheduled.stability),
            difficulty: round4(scheduled.difficulty),
            interval_days: round4(scheduled.interval_days),
            due: iso_from_unix(scheduled.due_unix),
            reps: scheduled.reps,
            lapses: scheduled.lapses,
            reviewed_at: iso_from_unix(now),
        })
    }

    /// `get_progress_overview()`
    pub fn get_progress_overview(&self) -> EngineResult<ProgressOverview> {
        let now = self.now();
        let cards = self.db.load_all_cards()?;
        let active: HashSet<String> = self.db.active_days()?.into_iter().collect();

        // Streak: consecutive active UTC days ending today or yesterday.
        let mut cursor = day_number(now);
        if !active.contains(&day_key(cursor * SECS_PER_DAY)) {
            cursor -= 1;
        }
        let mut streak_days: u32 = 0;
        while active.contains(&day_key(cursor * SECS_PER_DAY)) {
            streak_days = streak_days.saturating_add(1);
            cursor -= 1;
        }

        let (reviews_today, correct_today) = self.db.daily_stats(&day_key(now))?;
        let accuracy_today = if reviews_today == 0 {
            0.0
        } else {
            round_to(correct_today as f64 / reviews_today as f64, 3)
        };

        let mut parts: Vec<PartProgress> = Vec::with_capacity(4);
        let mut total_mastered = 0_usize;
        let mut due_now = 0_usize;
        for (index, label) in PART_LABELS.iter().enumerate() {
            let part = index as u8;
            let entries = self.catalog.by_part(part);
            let total = entries.len();
            let mut studied = 0_usize;
            let mut mastered = 0_usize;
            let mut due = 0_usize;
            let mut stability_sum = 0.0_f64;
            for entry in &entries {
                let Some(record) = cards.get(&entry.id) else {
                    continue;
                };
                if record.reps <= 0 {
                    continue;
                }
                studied += 1;
                stability_sum += record.stability;
                if record.state.is_mastered(record.stability) {
                    mastered += 1;
                }
                if record.due.is_some_and(|due_at| due_at <= now) {
                    due += 1;
                }
            }
            total_mastered += mastered;
            due_now += due;
            let mastery_pct = if total == 0 {
                0.0
            } else {
                round_to(mastered as f64 / total as f64 * 100.0, 1)
            };
            let average_stability = if studied == 0 {
                0.0
            } else {
                round2(stability_sum / studied as f64)
            };
            parts.push(PartProgress {
                part,
                label: (*label).to_string(),
                total,
                studied,
                mastered,
                due,
                mastery_pct,
                average_stability,
            });
        }

        Ok(ProgressOverview {
            parts,
            streak_days,
            reviews_today,
            correct_today,
            accuracy_today,
            total_cards: self.catalog.len(),
            total_mastered,
            due_now,
            generated_at: iso_from_unix(now),
        })
    }

    /// Current persisted FSRS state for one card (diagnostics and tests).
    pub fn card_state(&self, card_id: &str) -> EngineResult<Option<StoredSchedule>> {
        self.db.load_card(card_id)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rounding_helpers_are_stable() {
        assert_eq!(round4(3.922100067), 3.9221);
        assert_eq!(round4(0.006_944_444), 0.0069);
        assert_eq!(round2(12.345), 12.35);
        assert_eq!(round_to(0.666_666, 3), 0.667);
    }
}
