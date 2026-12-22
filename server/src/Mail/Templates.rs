use chrono::{DateTime, Utc};
use chrono_tz::Tz;

use crate::config::env::Config;
use crate::models::agent::LimitType;
use crate::models::notification::Kind;

#[derive(Debug, Clone)]
pub struct AlertEmailItem {
    pub agent_id: String,
    pub agent_name: String,
    pub limit_id: String,
    pub limit_type: LimitType,
    pub scope: String,
    pub kind: Kind,
    pub reset_at: Option<DateTime<Utc>>,
    pub local_time_str: String,
}

#[derive(Debug, Clone, Copy)]
pub enum Tone {
    Formal,
    Witty,
    Productive,
}

impl Tone {
    pub fn from_seed(seed: usize) -> Self {
        match seed % 3 {
            0 => Self::Formal,
            1 => Self::Witty,
            _ => Self::Productive,
        }
    }
}

pub fn escape_html(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for ch in input.chars() {
        match ch {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            _ => out.push(ch),
        }
    }
    out
}

pub fn format_local_time(dt: Option<DateTime<Utc>>, tz: Tz) -> String {
    match dt {
        Some(t) => t.with_timezone(&tz).format("%Y-%m-%d %H:%M %Z").to_string(),
        None => "Ready now".to_string(),
    }
}

pub fn subject_and_lead(
    tone: Tone,
    kind: Kind,
    limit_type: LimitType,
    agent_name: &str,
    local_time: &str,
) -> (String, String) {
    let limit_label = limit_type.label();
    match (kind, limit_type, tone) {
        (Kind::Reset, LimitType::FiveHour, Tone::Formal) => (
            format!("{agent_name}: 5-hour limit has reset"),
            format!("Your {limit_label} window for {agent_name} is now ready ({local_time})."),
        ),
        (Kind::Reset, LimitType::FiveHour, Tone::Witty) => (
            format!("{agent_name} is back at its desk"),
            format!(
                "{agent_name} finished its 5-hour coffee break ({local_time}) and is ready to code."
            ),
        ),
        (Kind::Reset, LimitType::FiveHour, Tone::Productive) => (
            format!("{agent_name} 5-hour quota ready — ship it"),
            format!(
                "{agent_name} ({limit_label}) cleared at {local_time}. Start your next session now."
            ),
        ),
        (Kind::Reset, LimitType::Weekly, Tone::Formal) => (
            format!("{agent_name}: Weekly limit has reset"),
            format!("Your {limit_label} allowance for {agent_name} renewed at {local_time}."),
        ),
        (Kind::Reset, LimitType::Weekly, Tone::Witty) => (
            format!("{agent_name} is back at its desk for the week"),
            format!("Fresh weekly tokens unlocked for {agent_name} at {local_time}."),
        ),
        (Kind::Reset, LimitType::Weekly, Tone::Productive) => (
            format!("{agent_name} weekly quota refreshed"),
            format!(
                "{agent_name} ({limit_label}) reset at {local_time}. Time to tackle the backlog."
            ),
        ),
        (Kind::Reset, LimitType::Monthly, Tone::Formal) => (
            format!("{agent_name}: Monthly limit has reset"),
            format!("Your {limit_label} quota for {agent_name} renewed at {local_time}."),
        ),
        (Kind::Reset, LimitType::Monthly, Tone::Witty) => (
            format!("{agent_name} has a brand new monthly tab"),
            format!("The monthly meter for {agent_name} rolled over at {local_time}."),
        ),
        (Kind::Reset, LimitType::Monthly, Tone::Productive) => (
            format!("{agent_name} monthly quota ready"),
            format!("{agent_name} ({limit_label}) reset at {local_time}. Plan your sprint."),
        ),
        (Kind::Soon, LimitType::FiveHour, Tone::Formal) => (
            format!("{agent_name}: 5-hour limit resets soon"),
            format!("Your {limit_label} limit for {agent_name} resets at {local_time}."),
        ),
        (Kind::Soon, LimitType::FiveHour, Tone::Witty) => (
            format!("{agent_name} is warming up the keyboard"),
            format!("{agent_name}'s {limit_label} cooldown ends at {local_time}."),
        ),
        (Kind::Soon, LimitType::FiveHour, Tone::Productive) => (
            format!("{agent_name} 5-hour reset coming up"),
            format!("Queue your next prompt: {agent_name} ({limit_label}) resets at {local_time}."),
        ),
        (Kind::Soon, LimitType::Weekly, Tone::Formal) => (
            format!("{agent_name}: Weekly limit resets soon"),
            format!("Your {limit_label} limit for {agent_name} resets at {local_time}."),
        ),
        (Kind::Soon, LimitType::Weekly, Tone::Witty) => (
            format!("{agent_name} weekly reset on the horizon"),
            format!("Almost there: {agent_name} ({limit_label}) refreshes at {local_time}."),
        ),
        (Kind::Soon, LimitType::Weekly, Tone::Productive) => (
            format!("{agent_name} weekly reset approaching"),
            format!("Prep your tasks: {agent_name} ({limit_label}) resets at {local_time}."),
        ),
        (Kind::Soon, LimitType::Monthly, Tone::Formal) => (
            format!("{agent_name}: Monthly limit resets soon"),
            format!("Your {limit_label} limit for {agent_name} resets at {local_time}."),
        ),
        (Kind::Soon, LimitType::Monthly, Tone::Witty) => (
            format!("{agent_name} monthly reset is right around the corner"),
            format!("Get ready: {agent_name} ({limit_label}) resets at {local_time}."),
        ),
        (Kind::Soon, LimitType::Monthly, Tone::Productive) => (
            format!("{agent_name} monthly reset soon"),
            format!(
                "Line up your next milestones for {agent_name} ({limit_label}) at {local_time}."
            ),
        ),
        (Kind::Today, LimitType::FiveHour, Tone::Formal) => (
            format!("{agent_name}: 5-hour limit resets today"),
            format!("Your {limit_label} limit for {agent_name} resets today at {local_time}."),
        ),
        (Kind::Today, LimitType::FiveHour, Tone::Witty) => (
            format!("{agent_name} clocks back in today"),
            format!("{agent_name} ({limit_label}) resets today at {local_time}."),
        ),
        (Kind::Today, LimitType::FiveHour, Tone::Productive) => (
            format!("{agent_name} resets today"),
            format!("Schedule time for {agent_name} ({limit_label}) today at {local_time}."),
        ),
        (Kind::Today, LimitType::Weekly, Tone::Formal) => (
            format!("{agent_name}: Weekly limit resets today"),
            format!("Your {limit_label} limit for {agent_name} resets today at {local_time}."),
        ),
        (Kind::Today, LimitType::Weekly, Tone::Witty) => (
            format!("{agent_name}'s weekly reset day is here"),
            format!(
                "Mark your calendar: {agent_name} ({limit_label}) resets today at {local_time}."
            ),
        ),
        (Kind::Today, LimitType::Weekly, Tone::Productive) => (
            format!("{agent_name} weekly reset today"),
            format!(
                "Plan today's work around {agent_name} ({limit_label}) resetting at {local_time}."
            ),
        ),
        (Kind::Today, LimitType::Monthly, Tone::Formal) => (
            format!("{agent_name}: Monthly limit resets today"),
            format!("Your {limit_label} limit for {agent_name} resets today at {local_time}."),
        ),
        (Kind::Today, LimitType::Monthly, Tone::Witty) => (
            format!("{agent_name}'s monthly reset day has arrived"),
            format!(
                "Fresh monthly quota for {agent_name} ({limit_label}) lands today at {local_time}."
            ),
        ),
        (Kind::Today, LimitType::Monthly, Tone::Productive) => (
            format!("{agent_name} monthly reset today"),
            format!("Your {limit_label} quota for {agent_name} resets today at {local_time}."),
        ),
    }
}

pub fn render_email_batch(
    config: &Config,
    items: &[AlertEmailItem],
    unsubscribe_token: &str,
    tone_seed: usize,
) -> (String, String, String) {
    let app_name = &config.app_name;
    let app_url = config.app_url.trim_end_matches('/');
    let unsubscribe_url = format!("{app_url}/unsubscribe?token={unsubscribe_token}");
    let tone = Tone::from_seed(tone_seed);

    let subject = if items.len() == 1 {
        let item = &items[0];
        let (subj, _) = subject_and_lead(
            tone,
            item.kind,
            item.limit_type,
            &item.agent_name,
            &item.local_time_str,
        );
        subj
    } else {
        format!("{app_name}: {} agent limit updates", items.len())
    };

    let header_html = match &config.email_logo_url {
        Some(url) => format!(
            "<img src=\"{}\" alt=\"{}\" width=\"48\" height=\"48\" style=\"display:block;border:0;\" />",
            escape_html(url),
            escape_html(app_name)
        ),
        None => format!(
            "<span style=\"font-size:20px;font-weight:700;color:#000000;\">{}</span>",
            escape_html(app_name)
        ),
    };

    let mut items_html = String::new();
    let mut items_text = String::new();

    for (idx, item) in items.iter().enumerate() {
        let (_, lead) = subject_and_lead(
            Tone::from_seed(tone_seed + idx),
            item.kind,
            item.limit_type,
            &item.agent_name,
            &item.local_time_str,
        );
        let start_url = format!("{app_url}/agents/{}?start={}", item.agent_id, item.limit_id);
        let scope_suffix = if item.scope.is_empty() {
            String::new()
        } else {
            format!(" ({})", item.scope)
        };
        let limit_desc = format!("{}{}", item.limit_type.label(), scope_suffix);

        items_html.push_str(&format!(
            "<div style=\"border:1px solid #e5e5e5;border-radius:8px;padding:16px;margin-bottom:12px;\">\
             <p style=\"margin:0 0 6px 0;font-size:16px;font-weight:700;color:#000000;\">{}</p>\
             <p style=\"margin:0 0 8px 0;font-size:14px;color:#000000;\">{}</p>\
             <p style=\"margin:0 0 12px 0;font-size:13px;color:#333333;\">Limit: {} &middot; Local reset time: {}</p>\
             <a href=\"{}\" style=\"display:inline-block;background-color:#5BB8FF;color:#000000;text-decoration:none;font-weight:600;font-size:14px;padding:10px 16px;border-radius:6px;\">Start window</a>\
             </div>",
            escape_html(&item.agent_name),
            escape_html(&lead),
            escape_html(&limit_desc),
            escape_html(&item.local_time_str),
            escape_html(&start_url)
        ));

        items_text.push_str(&format!(
            "- {}: {}\n  Limit: {} | Local reset time: {}\n  Start window: {}\n\n",
            item.agent_name, lead, limit_desc, item.local_time_str, start_url
        ));
    }

    let html = format!(
        "<!DOCTYPE html><html><body style=\"margin:0;padding:24px;background-color:#ffffff;font-family:Arial,sans-serif;color:#000000;\">\
         <div style=\"max-width:560px;margin:0 auto;\">\
         <div style=\"margin-bottom:20px;\">{header_html}</div>\
         {items_html}\
         <div style=\"margin-top:20px;\">\
         <a href=\"{}\" style=\"display:inline-block;background-color:#000000;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 16px;border-radius:6px;\">Open Dashboard</a>\
         </div>\
         <p style=\"margin-top:24px;font-size:12px;color:#555555;\">\
         <a href=\"{}\" style=\"color:#555555;\">Unsubscribe from email alerts</a>\
         </p>\
         </div></body></html>",
        escape_html(app_url),
        escape_html(&unsubscribe_url)
    );

    let text =
        format!("{app_name}\n\n{items_text}Dashboard: {app_url}\nUnsubscribe: {unsubscribe_url}\n");

    (subject, html, text)
}

#[cfg(test)]
mod tests {
    use super::*;
    use base64::Engine;
    use base64::engine::general_purpose::STANDARD;
    use std::collections::HashMap;

    fn test_config() -> Config {
        let mut map: HashMap<String, String> = HashMap::new();
        map.insert("APP_NAME".into(), "IdleDesk".into());
        map.insert("APP_URL".into(), "https://app.idledesk.dev".into());
        map.insert("PORT".into(), "8080".into());
        map.insert("MONGODB_URI".into(), "mongodb://localhost:27017".into());
        map.insert("MONGODB_DB".into(), "idledesk".into());
        map.insert("JWT_PUBLIC_KEY".into(), STANDARD.encode("pem"));
        map.insert("JWT_ISSUER".into(), "https://app.idledesk.dev".into());
        map.insert("JWT_AUDIENCE".into(), "idledesk".into());
        map.insert("DATA_KEY".into(), STANDARD.encode([1u8; 32]));
        map.insert("DATA_KEY_VERSION".into(), "1".into());
        map.insert("TOKEN_SECRET".into(), "tok".into());
        map.insert("TICK_SECRET".into(), "tick".into());
        map.insert("TICK_INTERVAL_SECONDS".into(), "60".into());
        map.insert("EMAIL_DAILY_CAP".into(), "50".into());
        map.insert("ALLOWED_ORIGIN".into(), "https://app.idledesk.dev".into());
        map.insert("TRUSTED_PROXY_HOPS".into(), "1".into());
        map.insert(
            "EMAIL_LOGO_URL".into(),
            "https://app.idledesk.dev/Brand/IdleDeskAppIcon512.png".into(),
        );
        Config::from_lookup(|k| map.get(k).cloned()).unwrap()
    }

    #[test]
    fn html_escapes_variables_and_includes_required_links() {
        let cfg = test_config();
        let items = vec![AlertEmailItem {
            agent_id: "ag-1".into(),
            agent_name: "Claude <Script>".into(),
            limit_id: "lim-1".into(),
            limit_type: LimitType::FiveHour,
            scope: String::new(),
            kind: Kind::Reset,
            reset_at: None,
            local_time_str: "2026-05-01 10:00 UTC".into(),
        }];
        let (subject, html, text) = render_email_batch(&cfg, &items, "unsub-tok", 1);
        assert!(subject.contains("is back at its desk"));
        assert!(!html.contains("<Script>"));
        assert!(html.contains("Claude &lt;Script&gt;"));
        assert!(html.contains("width=\"48\""));
        assert!(html.contains("https://app.idledesk.dev/agents/ag-1?start=lim-1"));
        assert!(html.contains("https://app.idledesk.dev/unsubscribe?token=unsub-tok"));
        assert!(text.contains("https://app.idledesk.dev/agents/ag-1?start=lim-1"));
    }
}
