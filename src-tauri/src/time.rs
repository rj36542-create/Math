//! Minimal UTC time helpers (no external date dependency).

use std::time::{SystemTime, UNIX_EPOCH};

pub const SECS_PER_MINUTE: i64 = 60;
pub const SECS_PER_DAY: i64 = 86_400;

/// Current wall-clock time in Unix seconds (clamped at the epoch on clock errors).
pub fn current_unix() -> i64 {
    match SystemTime::now().duration_since(UNIX_EPOCH) {
        Ok(duration) => i64::try_from(duration.as_secs()).unwrap_or(i64::MAX),
        Err(_) => 0,
    }
}

/// Whole UTC days since 1970-01-01.
pub const fn day_number(unix_secs: i64) -> i64 {
    unix_secs.div_euclid(SECS_PER_DAY)
}

/// UTC calendar date as `YYYY-MM-DD`.
pub fn day_key(unix_secs: i64) -> String {
    let (year, month, day) = civil_from_days(day_number(unix_secs));
    format!("{year:04}-{month:02}-{day:02}")
}

/// UTC timestamp as `YYYY-MM-DDTHH:MM:SSZ` (RFC 3339, whole seconds).
pub fn iso_from_unix(unix_secs: i64) -> String {
    let days = day_number(unix_secs);
    let rem = unix_secs.rem_euclid(SECS_PER_DAY);
    let (year, month, day) = civil_from_days(days);
    let hour = rem / 3600;
    let minute = (rem % 3600) / 60;
    let second = rem % 60;
    format!("{year:04}-{month:02}-{day:02}T{hour:02}:{minute:02}:{second:02}Z")
}

/// Howard Hinnant's `civil_from_days` algorithm (days since 1970-01-01 → y/m/d).
const fn civil_from_days(days_since_epoch: i64) -> (i64, u32, u32) {
    let z = days_since_epoch + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = z - era * 146_097; // [0, 146096]
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365; // [0, 399]
    let year = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100); // [0, 365]
    let mp = (5 * doy + 2) / 153; // [0, 11]
    let day = doy - (153 * mp + 2) / 5 + 1; // [1, 31]
    let month = if mp < 10 { mp + 3 } else { mp - 9 }; // [1, 12]
    (
        if month <= 2 { year + 1 } else { year },
        month as u32,
        day as u32,
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn formats_epoch_and_known_timestamps() {
        assert_eq!(iso_from_unix(0), "1970-01-01T00:00:00Z");
        assert_eq!(iso_from_unix(1_700_000_000), "2023-11-14T22:13:20Z");
        assert_eq!(iso_from_unix(1_798_502_400), "2026-12-29T00:00:00Z");
        assert_eq!(day_key(1_700_000_000), "2023-11-14");
    }

    #[test]
    fn handles_leap_days_and_pre_epoch_values() {
        assert_eq!(iso_from_unix(951_782_400), "2000-02-29T00:00:00Z");
        assert_eq!(iso_from_unix(1_709_164_800), "2024-02-29T00:00:00Z");
        assert_eq!(iso_from_unix(-1), "1969-12-31T23:59:59Z");
        assert_eq!(day_number(-1), -1);
        assert_eq!(day_key(-86_400), "1969-12-31");
    }
}
