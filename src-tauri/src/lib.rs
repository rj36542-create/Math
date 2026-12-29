//! Math Mastery Rust engine: curriculum catalog, FSRS-7 scheduler, SQLite store,
//! deterministic session builder, and (behind the `desktop` feature) the Tauri shell.

pub mod catalog;
pub mod db;
pub mod engine;
pub mod error;
pub mod scheduler;
pub mod session;
pub mod time;

#[cfg(feature = "desktop")]
pub mod desktop;

pub use engine::{AnswerResult, Engine, PartProgress, ProgressOverview};
pub use error::{EngineError, EngineResult};
pub use session::{PlannedCard, SessionPlan};

#[cfg(feature = "desktop")]
pub use desktop::run_desktop;

/// Tauri application entry point shared by desktop and mobile targets.
/// On Android this expands to the JNI entry point that the generated
/// Android project loads from `libmath_mastery_lib.so`.
#[cfg(feature = "desktop")]
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    desktop::run_desktop();
}
