use chrono::{DateTime, Datelike, Days, Duration, NaiveDate, NaiveDateTime, TimeZone, Utc};
use chrono_tz::Tz;

use crate::models::agent::{Limit, LimitType, Status};
use crate::models::error::AppError;

pub fn start_five_hour(
    limit: &Limit,
    started_at: Option<DateTime<Utc>>,
    now: DateTime<Utc>,
) -> Result<Limit, AppError> {
    if limit.limit_type != LimitType::FiveHour {
        return Err(AppError::BadRequest(
            "Only FIVE_HOUR limits can be started".to_string(),
        ));
    }
    if limit.status == Status::Cooling && limit.next_reset_at.is_some_and(|t| t > now) {
        return Err(AppError::Conflict(
            "Limit window is already active".to_string(),
        ));
    }
    let start = started_at.unwrap_or(now);
    if start > now {
        return Err(AppError::BadRequest(
            "startedAt cannot be in the future".to_string(),
        ));
    }
    let mins = i64::from(limit.window_minutes.unwrap_or(300));
    let next_reset = start + Duration::minutes(mins);
    let mut updated = limit.clone();
    if next_reset <= now {
        updated.status = Status::Ready;
        updated.next_reset_at = None;
    } else {
        updated.status = Status::Cooling;
        updated.next_reset_at = Some(next_reset);
    }
    Ok(updated)
}

pub fn advance_limit(
    limit: &Limit,
    now: DateTime<Utc>,
    tz: Tz,
    original_day: Option<u32>,
) -> Limit {
    let mut updated = limit.clone();
    let Some(mut reset_at) = updated.next_reset_at else {
        return updated;
    };
    if reset_at > now {
        return updated;
    }

    match updated.limit_type {
        LimitType::FiveHour => {
            updated.status = Status::Ready;
            updated.next_reset_at = None;
        }
        LimitType::Weekly => {
            while reset_at <= now {
                reset_at = add_weekly_dst_safe(reset_at, tz);
            }
            updated.status = Status::Cooling;
            updated.next_reset_at = Some(reset_at);
        }
        LimitType::Monthly => {
            let anchor_day = original_day.unwrap_or_else(|| reset_at.with_timezone(&tz).day());
            while reset_at <= now {
                reset_at = add_monthly_clamped(reset_at, tz, anchor_day);
            }
            updated.status = Status::Cooling;
            updated.next_reset_at = Some(reset_at);
        }
    }
    updated
}

pub fn add_weekly_dst_safe(dt: DateTime<Utc>, tz: Tz) -> DateTime<Utc> {
    let local = dt.with_timezone(&tz);
    let target_date = local.date_naive() + Days::new(7);
    let naive = NaiveDateTime::new(target_date, local.time());
    resolve_local_datetime(tz, naive)
}

pub fn add_monthly_clamped(dt: DateTime<Utc>, tz: Tz, original_day: u32) -> DateTime<Utc> {
    let local = dt.with_timezone(&tz);
    let (year, month) = if local.month() == 12 {
        (local.year() + 1, 1)
    } else {
        (local.year(), local.month() + 1)
    };
    let last_day = days_in_month(year, month);
    let clamped_day = original_day.min(last_day);
    let target_date =
        NaiveDate::from_ymd_opt(year, month, clamped_day).unwrap_or(local.date_naive());
    let naive = NaiveDateTime::new(target_date, local.time());
    resolve_local_datetime(tz, naive)
}

fn days_in_month(year: i32, month: u32) -> u32 {
    let (next_year, next_month) = if month == 12 {
        (year + 1, 1)
    } else {
        (year, month + 1)
    };
    let first_of_next = NaiveDate::from_ymd_opt(next_year, next_month, 1).unwrap();
    first_of_next.pred_opt().unwrap().day()
}

fn resolve_local_datetime(tz: Tz, naive: NaiveDateTime) -> DateTime<Utc> {
    match tz.from_local_datetime(&naive) {
        chrono::LocalResult::Single(dt) => dt.with_timezone(&Utc),
        chrono::LocalResult::Ambiguous(early, _) => early.with_timezone(&Utc),
        chrono::LocalResult::None => {
            let shifted = naive + Duration::hours(1);
            match tz.from_local_datetime(&shifted) {
                chrono::LocalResult::Single(dt) => dt.with_timezone(&Utc),
                chrono::LocalResult::Ambiguous(early, _) => early.with_timezone(&Utc),
                chrono::LocalResult::None => Utc.from_utc_datetime(&naive),
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::agent::Anchor;
    use chrono::{TimeZone, Timelike};

    fn sample_limit(
        limit_type: LimitType,
        anchor: Anchor,
        next_reset_at: Option<DateTime<Utc>>,
        status: Status,
    ) -> Limit {
        Limit {
            id: "lim-1".to_string(),
            limit_type,
            scope: String::new(),
            anchor,
            window_minutes: if limit_type == LimitType::FiveHour {
                Some(300)
            } else {
                None
            },
            next_reset_at,
            status,
            alerts_enabled: true,
        }
    }

    #[test]
    fn weekly_dst_spring_forward_keeps_local_clock_time() {
        let tz: Tz = "America/New_York".parse().unwrap();
        let start = tz
            .with_ymd_and_hms(2026, 3, 2, 9, 0, 0)
            .unwrap()
            .with_timezone(&Utc);
        let limit = sample_limit(
            LimitType::Weekly,
            Anchor::Fixed,
            Some(start),
            Status::Cooling,
        );
        let now = start + Duration::seconds(1);
        let next = advance_limit(&limit, now, tz, None);
        let next_local = next.next_reset_at.unwrap().with_timezone(&tz);
        assert_eq!(next_local.hour(), 9);
        assert_eq!(next_local.minute(), 0);
        assert_eq!(next_local.day(), 9);
        assert_eq!(next.status, Status::Cooling);
    }

    #[test]
    fn monthly_31st_clamps_to_feb_and_restores_in_march() {
        let tz: Tz = "UTC".parse().unwrap();
        let jan_31 = Utc.with_ymd_and_hms(2026, 1, 31, 10, 0, 0).unwrap();
        let feb = add_monthly_clamped(jan_31, tz, 31);
        assert_eq!(feb, Utc.with_ymd_and_hms(2026, 2, 28, 10, 0, 0).unwrap());
        let mar = add_monthly_clamped(feb, tz, 31);
        assert_eq!(mar, Utc.with_ymd_and_hms(2026, 3, 31, 10, 0, 0).unwrap());
    }

    #[test]
    fn late_server_advances_weekly_past_now() {
        let tz: Tz = "UTC".parse().unwrap();
        let initial = Utc.with_ymd_and_hms(2026, 1, 1, 12, 0, 0).unwrap();
        let limit = sample_limit(
            LimitType::Weekly,
            Anchor::Fixed,
            Some(initial),
            Status::Cooling,
        );
        let now = initial + Days::new(16);
        let next = advance_limit(&limit, now, tz, None);
        assert!(next.next_reset_at.unwrap() > now);
        assert_eq!(
            next.next_reset_at.unwrap(),
            Utc.with_ymd_and_hms(2026, 1, 22, 12, 0, 0).unwrap()
        );
    }

    #[test]
    fn fixed_five_hour_becomes_ready_when_time_passes() {
        let tz: Tz = "UTC".parse().unwrap();
        let reset_at = Utc.with_ymd_and_hms(2026, 5, 1, 15, 0, 0).unwrap();
        let limit = sample_limit(
            LimitType::FiveHour,
            Anchor::Fixed,
            Some(reset_at),
            Status::Cooling,
        );
        let next = advance_limit(&limit, reset_at, tz, None);
        assert_eq!(next.status, Status::Ready);
        assert!(next.next_reset_at.is_none());
    }

    #[test]
    fn double_start_five_hour_returns_conflict() {
        let now = Utc.with_ymd_and_hms(2026, 5, 1, 10, 0, 0).unwrap();
        let limit = sample_limit(LimitType::FiveHour, Anchor::FirstUse, None, Status::Ready);
        let started = start_five_hour(&limit, Some(now), now).unwrap();
        assert_eq!(started.status, Status::Cooling);
        let err = start_five_hour(
            &started,
            Some(now + Duration::minutes(10)),
            now + Duration::minutes(10),
        )
        .unwrap_err();
        assert!(matches!(err, AppError::Conflict(_)));
    }
}
