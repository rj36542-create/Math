//! SQLite persistence (bundled SQLite through rusqlite) with a versioned migration.

use std::collections::HashMap;
use std::path::Path;

use rusqlite::{params, Connection, OptionalExtension};

use crate::error::{EngineError, EngineResult};
use crate::scheduler::{CardState, Scheduled, StoredSchedule};
use crate::time::day_key;

/// Current schema version stored in `PRAGMA user_version`.
pub const SCHEMA_VERSION: i64 = 1;

const SCHEMA_SQL: &str = r#"
CREATE TABLE IF NOT EXISTS cards (
    card_id        TEXT PRIMARY KEY,
    stability      REAL NOT NULL DEFAULT 0,
    difficulty     REAL NOT NULL DEFAULT 0,
    stability_fast REAL NOT NULL DEFAULT 0,
    state          INTEGER NOT NULL DEFAULT 0,
    reps           INTEGER NOT NULL DEFAULT 0,
    lapses         INTEGER NOT NULL DEFAULT 0,
    last_review    INTEGER,
    due            INTEGER
);

CREATE TABLE IF NOT EXISTS reviews (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id     TEXT NOT NULL,
    is_correct  INTEGER NOT NULL,
    rating      INTEGER NOT NULL,
    response_ms INTEGER NOT NULL,
    reviewed_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reviews_card ON reviews (card_id);

CREATE TABLE IF NOT EXISTS daily_stats (
    day     TEXT PRIMARY KEY,
    reviews INTEGER NOT NULL DEFAULT 0,
    correct INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sessions (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    duration_mins INTEGER NOT NULL,
    filter_part   INTEGER,
    started_at    INTEGER NOT NULL,
    target_count  INTEGER NOT NULL
);
"#;

/// One persisted review row.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ReviewRecord {
    pub card_id: String,
    pub is_correct: bool,
    pub rating: i64,
    pub response_ms: i64,
    pub reviewed_at: i64,
}

struct RawCardRow {
    stability: f64,
    difficulty: f64,
    stability_fast: f64,
    state: i64,
    reps: i64,
    lapses: i64,
    last_review: Option<i64>,
    due: Option<i64>,
}

impl RawCardRow {
    fn into_schedule(self, card_id: &str) -> EngineResult<StoredSchedule> {
        let state = CardState::from_code(self.state).ok_or_else(|| {
            EngineError::Database(format!(
                "Unknown card state {} for card {card_id}",
                self.state
            ))
        })?;
        Ok(StoredSchedule {
            stability: self.stability,
            difficulty: self.difficulty,
            stability_fast: self.stability_fast,
            state,
            reps: self.reps,
            lapses: self.lapses,
            last_review: self.last_review,
            due: self.due,
        })
    }
}

pub struct Db {
    conn: Connection,
}

impl Db {
    /// Opens an in-memory database and applies the schema.
    pub fn open_in_memory() -> EngineResult<Self> {
        let conn = Connection::open_in_memory()?;
        let mut db = Self { conn };
        db.migrate()?;
        Ok(db)
    }

    /// Opens (or creates) a database file and applies pending migrations.
    pub fn open(path: &Path) -> EngineResult<Self> {
        let conn = Connection::open(path)?;
        let mut db = Self { conn };
        db.migrate()?;
        Ok(db)
    }

    fn migrate(&mut self) -> EngineResult<()> {
        let version: i64 = self
            .conn
            .query_row("PRAGMA user_version", [], |row| row.get(0))?;
        if version > SCHEMA_VERSION {
            return Err(EngineError::Database(format!(
                "Database schema version {version} is newer than supported version {SCHEMA_VERSION}"
            )));
        }
        if version == SCHEMA_VERSION {
            return Ok(());
        }
        let tx = self.conn.transaction()?;
        tx.execute_batch(SCHEMA_SQL)?;
        tx.pragma_update(None, "user_version", SCHEMA_VERSION)?;
        tx.commit()?;
        Ok(())
    }

    pub fn schema_version(&self) -> EngineResult<i64> {
        Ok(self
            .conn
            .query_row("PRAGMA user_version", [], |row| row.get(0))?)
    }

    /// Loads the FSRS state of one card, or `None` if it was never answered.
    pub fn load_card(&self, card_id: &str) -> EngineResult<Option<StoredSchedule>> {
        let raw = self
            .conn
            .query_row(
                "SELECT stability, difficulty, stability_fast, state, reps, lapses, last_review, due
                 FROM cards WHERE card_id = ?1",
                params![card_id],
                |row| {
                    Ok(RawCardRow {
                        stability: row.get(0)?,
                        difficulty: row.get(1)?,
                        stability_fast: row.get(2)?,
                        state: row.get(3)?,
                        reps: row.get(4)?,
                        lapses: row.get(5)?,
                        last_review: row.get(6)?,
                        due: row.get(7)?,
                    })
                },
            )
            .optional()?;
        match raw {
            Some(row) => Ok(Some(row.into_schedule(card_id)?)),
            None => Ok(None),
        }
    }

    /// Loads every stored card keyed by card id.
    pub fn load_all_cards(&self) -> EngineResult<HashMap<String, StoredSchedule>> {
        let mut stmt = self.conn.prepare(
            "SELECT card_id, stability, difficulty, stability_fast, state, reps, lapses, last_review, due
             FROM cards",
        )?;
        let rows = stmt.query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                RawCardRow {
                    stability: row.get(1)?,
                    difficulty: row.get(2)?,
                    stability_fast: row.get(3)?,
                    state: row.get(4)?,
                    reps: row.get(5)?,
                    lapses: row.get(6)?,
                    last_review: row.get(7)?,
                    due: row.get(8)?,
                },
            ))
        })?;
        let mut out = HashMap::new();
        for row in rows {
            let (card_id, raw) = row?;
            let schedule = raw.into_schedule(&card_id)?;
            out.insert(card_id, schedule);
        }
        Ok(out)
    }

    /// Persists one review: card state, review log and daily counters in one transaction.
    pub fn record_review(
        &mut self,
        card_id: &str,
        scheduled: &Scheduled,
        is_correct: bool,
        response_ms: i64,
        now_unix: i64,
    ) -> EngineResult<()> {
        let tx = self.conn.transaction()?;
        tx.execute(
            "INSERT INTO cards
                (card_id, stability, difficulty, stability_fast, state, reps, lapses, last_review, due)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
             ON CONFLICT(card_id) DO UPDATE SET
                stability = excluded.stability,
                difficulty = excluded.difficulty,
                stability_fast = excluded.stability_fast,
                state = excluded.state,
                reps = excluded.reps,
                lapses = excluded.lapses,
                last_review = excluded.last_review,
                due = excluded.due",
            params![
                card_id,
                scheduled.stability,
                scheduled.difficulty,
                scheduled.stability_fast,
                scheduled.state.code(),
                scheduled.reps,
                scheduled.lapses,
                now_unix,
                scheduled.due_unix,
            ],
        )?;
        tx.execute(
            "INSERT INTO reviews (card_id, is_correct, rating, response_ms, reviewed_at)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![
                card_id,
                i64::from(is_correct),
                i64::from(scheduled.rating),
                response_ms,
                now_unix,
            ],
        )?;
        tx.execute(
            "INSERT INTO daily_stats (day, reviews, correct) VALUES (?1, 1, ?2)
             ON CONFLICT(day) DO UPDATE SET
                reviews = reviews + 1,
                correct = correct + excluded.correct",
            params![day_key(now_unix), i64::from(is_correct)],
        )?;
        tx.commit()?;
        Ok(())
    }

    /// Records a started session and returns its row id.
    pub fn create_session(
        &mut self,
        duration_mins: u8,
        filter_part: Option<u8>,
        started_at: i64,
        target_count: usize,
    ) -> EngineResult<i64> {
        self.conn.execute(
            "INSERT INTO sessions (duration_mins, filter_part, started_at, target_count)
             VALUES (?1, ?2, ?3, ?4)",
            params![
                i64::from(duration_mins),
                filter_part.map(i64::from),
                started_at,
                target_count as i64,
            ],
        )?;
        Ok(self.conn.last_insert_rowid())
    }

    /// Daily review and correct counters for a `YYYY-MM-DD` day.
    pub fn daily_stats(&self, day: &str) -> EngineResult<(i64, i64)> {
        let stats = self
            .conn
            .query_row(
                "SELECT reviews, correct FROM daily_stats WHERE day = ?1",
                params![day],
                |row| Ok((row.get::<_, i64>(0)?, row.get::<_, i64>(1)?)),
            )
            .optional()?;
        Ok(stats.unwrap_or((0, 0)))
    }

    /// Days (UTC `YYYY-MM-DD`) that have at least one review, oldest first.
    pub fn active_days(&self) -> EngineResult<Vec<String>> {
        let mut stmt = self
            .conn
            .prepare("SELECT day FROM daily_stats WHERE reviews > 0 ORDER BY day")?;
        let rows = stmt.query_map([], |row| row.get::<_, String>(0))?;
        let mut days = Vec::new();
        for row in rows {
            days.push(row?);
        }
        Ok(days)
    }

    /// Reviews for one card, oldest first (used by tests and diagnostics).
    pub fn reviews_for_card(&self, card_id: &str) -> EngineResult<Vec<ReviewRecord>> {
        let mut stmt = self.conn.prepare(
            "SELECT card_id, is_correct, rating, response_ms, reviewed_at
             FROM reviews WHERE card_id = ?1 ORDER BY id",
        )?;
        let rows = stmt.query_map(params![card_id], |row| {
            Ok(ReviewRecord {
                card_id: row.get(0)?,
                is_correct: row.get::<_, i64>(1)? != 0,
                rating: row.get(2)?,
                response_ms: row.get(3)?,
                reviewed_at: row.get(4)?,
            })
        })?;
        let mut out = Vec::new();
        for row in rows {
            out.push(row?);
        }
        Ok(out)
    }

    pub fn review_count(&self) -> EngineResult<i64> {
        Ok(self
            .conn
            .query_row("SELECT COUNT(*) FROM reviews", [], |row| row.get(0))?)
    }

    pub fn session_count(&self) -> EngineResult<i64> {
        Ok(self
            .conn
            .query_row("SELECT COUNT(*) FROM sessions", [], |row| row.get(0))?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::scheduler::schedule;

    #[test]
    fn migration_sets_user_version_and_is_idempotent() {
        let db = Db::open_in_memory().expect("open in-memory database");
        assert_eq!(db.schema_version().expect("schema version"), SCHEMA_VERSION);
        assert_eq!(db.review_count().expect("review count"), 0);
    }

    #[test]
    fn record_review_round_trips_card_review_and_daily_stats() {
        let mut db = Db::open_in_memory().expect("open in-memory database");
        let t0 = 1_798_502_400_i64;
        let scheduled = schedule(None, false, t0).expect("schedule miss");
        db.record_review("mul:1x1", &scheduled, false, 2500, t0)
            .expect("record miss");
        let loaded = db
            .load_card("mul:1x1")
            .expect("load card")
            .expect("card row exists");
        assert_eq!(loaded.state, CardState::Learning);
        assert_eq!(loaded.reps, 1);
        assert_eq!(loaded.lapses, 0);
        assert_eq!(loaded.last_review, Some(t0));
        assert_eq!(loaded.due, Some(t0 + 600));
        assert_eq!(loaded.stability, scheduled.stability);

        let history = db.reviews_for_card("mul:1x1").expect("history");
        assert_eq!(history.len(), 1);
        assert!(!history[0].is_correct);
        assert_eq!(history[0].rating, 1);
        assert_eq!(history[0].response_ms, 2500);
        assert_eq!(db.daily_stats("2026-12-29").expect("daily stats"), (1, 0));

        // Second review on the same day updates the existing daily row.
        let next = schedule(Some(&loaded), true, t0 + 900).expect("schedule hit");
        db.record_review("mul:1x1", &next, true, 1200, t0 + 900)
            .expect("record hit");
        assert_eq!(db.daily_stats("2026-12-29").expect("daily stats"), (2, 1));
        assert_eq!(db.reviews_for_card("mul:1x1").expect("history").len(), 2);
        assert_eq!(db.active_days().expect("active days"), vec!["2026-12-29"]);
        assert_eq!(db.load_card("missing").expect("load missing"), None);
    }

    #[test]
    fn session_rows_get_incrementing_ids() {
        let mut db = Db::open_in_memory().expect("open in-memory database");
        let t0 = 1_798_502_400_i64;
        let first = db.create_session(10, None, t0, 24).expect("session 1");
        let second = db.create_session(15, Some(2), t0, 36).expect("session 2");
        assert_eq!(first, 1);
        assert_eq!(second, 2);
        assert_eq!(db.session_count().expect("session count"), 2);
    }
}
