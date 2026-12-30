use std::fmt;

/// Typed engine errors. Command handlers return them as `Result<T, String>`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum EngineError {
    InvalidDuration(i64),
    InvalidPart(i64),
    UnknownCard(String),
    InvalidResponseTime(i64),
    Database(String),
    Catalog(String),
    Scheduler(String),
    Serialization(String),
    Io(String),
}

impl fmt::Display for EngineError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidDuration(mins) => {
                write!(
                    f,
                    "Invalid duration: {mins} minutes. Allowed: 10, 20, 30, 60, 90, 120, 150, 200."
                )
            }
            Self::InvalidPart(part) => {
                write!(f, "Invalid part filter: {part}. Allowed: none, 0, 1, 2, 3.")
            }
            Self::UnknownCard(id) => write!(f, "Unknown card: {id}"),
            Self::InvalidResponseTime(ms) => write!(f, "Invalid response time: {ms} ms"),
            Self::Database(message) => write!(f, "Database error: {message}"),
            Self::Catalog(message) => write!(f, "Catalog error: {message}"),
            Self::Scheduler(message) => write!(f, "Scheduler error: {message}"),
            Self::Serialization(message) => write!(f, "Serialization error: {message}"),
            Self::Io(message) => write!(f, "I/O error: {message}"),
        }
    }
}

impl std::error::Error for EngineError {}

impl From<rusqlite::Error> for EngineError {
    fn from(error: rusqlite::Error) -> Self {
        Self::Database(error.to_string())
    }
}

impl From<serde_json::Error> for EngineError {
    fn from(error: serde_json::Error) -> Self {
        Self::Serialization(error.to_string())
    }
}

impl From<std::io::Error> for EngineError {
    fn from(error: std::io::Error) -> Self {
        Self::Io(error.to_string())
    }
}

pub type EngineResult<T> = Result<T, EngineError>;
