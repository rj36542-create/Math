//! Tauri v2 desktop shell (compiled only with `--features desktop`).
//!
//! Every command returns `Result<T, String>`; command handlers never panic.

use std::sync::Mutex;

use tauri::{Manager, State};

use crate::engine::{AnswerResult, Engine, ProgressOverview};
use crate::session::SessionPlan;

struct AppState {
    engine: Mutex<Engine>,
}

impl AppState {
    fn with_engine<T>(
        &self,
        action: impl FnOnce(&mut Engine) -> crate::error::EngineResult<T>,
    ) -> Result<T, String> {
        let mut engine = self
            .engine
            .lock()
            .map_err(|_| "The study engine lock was interrupted. Restart the app.".to_string())?;
        action(&mut engine).map_err(|error| error.to_string())
    }

    fn read_engine<T>(
        &self,
        action: impl FnOnce(&Engine) -> crate::error::EngineResult<T>,
    ) -> Result<T, String> {
        let engine = self
            .engine
            .lock()
            .map_err(|_| "The study engine lock was interrupted. Restart the app.".to_string())?;
        action(&engine).map_err(|error| error.to_string())
    }
}

/// `get_daily_session(duration_mins, filter_part)`
#[tauri::command]
fn get_daily_session(
    state: State<'_, AppState>,
    duration_mins: i64,
    filter_part: Option<i64>,
) -> Result<SessionPlan, String> {
    state.with_engine(|engine| engine.get_daily_session(duration_mins, filter_part))
}

/// `submit_answer(card_id, is_correct, response_ms)`
#[tauri::command]
fn submit_answer(
    state: State<'_, AppState>,
    card_id: String,
    is_correct: bool,
    response_ms: i64,
) -> Result<AnswerResult, String> {
    state.with_engine(|engine| engine.submit_answer(&card_id, is_correct, response_ms))
}

/// `get_progress_overview()`
#[tauri::command]
fn get_progress_overview(state: State<'_, AppState>) -> Result<ProgressOverview, String> {
    state.read_engine(|engine| engine.get_progress_overview())
}

/// Starts the Tauri desktop window. Database lives in the per-user app data folder.
pub fn run_desktop() {
    let result = tauri::Builder::default()
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&data_dir)?;
            let db_path = data_dir.join("math-mastery.sqlite3");
            let engine = Engine::open(&db_path)?;
            app.manage(AppState {
                engine: Mutex::new(engine),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_daily_session,
            submit_answer,
            get_progress_overview
        ])
        .run(tauri::generate_context!());
    if let Err(error) = result {
        eprintln!("Math Mastery desktop runtime error: {error}");
    }
}
