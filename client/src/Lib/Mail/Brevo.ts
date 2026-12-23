import { getEnv, isBrevoConfigured } from "@/Lib/Config/Env";

interface SendEmailInput {
  toEmail: string;
  toName?: string;
  subject: string;
  htmlContent: string;
  textContent: string;
}

export interface SendEmailResult {
  skipped: boolean;
  status?: number;
  messageId?: string;
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  if (!isBrevoConfigured()) {
    console.warn("[brevo] skipped: BREVO_API_KEY, BREVO_SENDER_EMAIL, or BREVO_SENDER_NAME missing");
    return { skipped: true };
  }

  const env = getEnv();
  let delayMs = 200;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "api-key": env.BREVO_API_KEY ?? "",
        },
        body: JSON.stringify({
          sender: {
            email: env.BREVO_SENDER_EMAIL,
            name: env.BREVO_SENDER_NAME,
          },
          to: [
            {
              email: input.toEmail,
              name: input.toName || input.toEmail,
            },
          ],
          subject: input.subject,
          htmlContent: input.htmlContent,
          textContent: input.textContent,
        }),
      });

      const bodyText = await response.text();
      let parsedBody: { messageId?: string; message?: string; code?: string } | null = null;
      try {
        parsedBody = JSON.parse(bodyText) as { messageId?: string; message?: string; code?: string };
      } catch {}

      if (response.ok) {
        console.info("[brevo] sent", {
          status: response.status,
          messageId: parsedBody?.messageId ?? null,
          subject: input.subject,
        });
        return {
          skipped: false,
          status: response.status,
          messageId: parsedBody?.messageId,
        };
      }

      const detail = parsedBody?.message || bodyText || response.statusText;
      console.error("[brevo] error", {
        status: response.status,
        attempt,
        detail,
      });

      if (response.status >= 400 && response.status < 500 && response.status !== 429) {
        throw new Error(`Brevo rejected (${response.status}): ${detail}`);
      }

      if (attempt === 3) {
        throw new Error(`Brevo failed (${response.status}): ${detail}`);
      }
    } catch (error) {
      if (attempt === 3 || (error instanceof Error && error.message.startsWith("Brevo rejected"))) {
        throw error;
      }
      console.warn("[brevo] retrying after transient error", {
        attempt,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    await new Promise((resolve) => setTimeout(resolve, delayMs));
    delayMs *= 2;
  }

  throw new Error("Brevo request failed after retries");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderEmailShell(options: {
  appName: string;
  appUrl: string;
  preheader: string;
  badgeText: string;
  badgeBg: string;
  badgeColor: string;
  title: string;
  lead: string;
  details?: Array<{ label: string; value: string }>;
  ctaLabel: string;
  ctaUrl: string;
  secondaryNote?: string;
  footerLinks?: Array<{ label: string; url: string }>;
}): string {
  const baseUrl = options.appUrl.replace(/\/+$/, "");
  const logoUrl = `${baseUrl}/brand/idledesk-icon.png`;
  const appNameEsc = escapeHtml(options.appName);

  const detailRows =
    options.details && options.details.length > 0
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;border:1px solid #E5E7EB;border-radius:12px;background-color:#F3F4F6;border-collapse:separate;">
          ${options.details
            .map(
              (row, index) => `<tr>
                <td style="padding:${index === 0 ? "12px 16px 8px" : index === options.details!.length - 1 ? "8px 16px 12px" : "8px 16px"};font-size:12px;line-height:18px;color:#5F6470;font-weight:500;${index > 0 ? "border-top:1px solid #E5E7EB;" : ""}">${escapeHtml(row.label)}</td>
                <td align="right" style="padding:${index === 0 ? "12px 16px 8px" : index === options.details!.length - 1 ? "8px 16px 12px" : "8px 16px"};font-size:13px;line-height:18px;color:#101114;font-weight:600;font-variant-numeric:tabular-nums;${index > 0 ? "border-top:1px solid #E5E7EB;" : ""}">${escapeHtml(row.value)}</td>
              </tr>`
            )
            .join("")}
        </table>`
      : "";

  const footerLinksHtml =
    options.footerLinks && options.footerLinks.length > 0
      ? options.footerLinks
          .map(
            (link) =>
              `<a href="${escapeHtml(link.url)}" style="color:#5F6470;text-decoration:underline;">${escapeHtml(link.label)}</a>`
          )
          .join(" &middot; ")
      : `<a href="${escapeHtml(baseUrl)}" style="color:#5F6470;text-decoration:underline;">${appNameEsc}</a>`;

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1.0" />
    <title>${escapeHtml(options.title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F3F4F6;color:#101114;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(options.preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F3F4F6;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;">
            <tr>
              <td style="padding:0 4px 16px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="vertical-align:middle;">
                      <a href="${escapeHtml(baseUrl)}" style="text-decoration:none;color:#101114;display:inline-block;">
                        <table role="presentation" cellpadding="0" cellspacing="0">
                          <tr>
                            <td style="vertical-align:middle;padding-right:10px;">
                              <img src="${escapeHtml(logoUrl)}" alt="${appNameEsc}" width="28" height="28" style="display:block;width:28px;height:28px;border-radius:8px;border:0;" />
                            </td>
                            <td style="vertical-align:middle;font-size:16px;font-weight:700;letter-spacing:-0.01em;color:#101114;">
                              ${appNameEsc}
                            </td>
                          </tr>
                        </table>
                      </a>
                    </td>
                    <td align="right" style="vertical-align:middle;font-size:12px;color:#5F6470;font-weight:500;">
                      Limit Time Scheduler
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="background-color:#FFFFFF;border:1px solid #E5E7EB;border-radius:20px;padding:28px 24px;">
                <span style="display:inline-block;padding:4px 10px;border-radius:9999px;background-color:${options.badgeBg};color:${options.badgeColor};font-size:12px;font-weight:600;line-height:16px;margin-bottom:14px;">
                  ${escapeHtml(options.badgeText)}
                </span>
                <h1 style="margin:0 0 10px;font-size:20px;line-height:28px;font-weight:700;letter-spacing:-0.02em;color:#101114;">
                  ${escapeHtml(options.title)}
                </h1>
                <p style="margin:0;font-size:14px;line-height:22px;color:#5F6470;">
                  ${escapeHtml(options.lead)}
                </p>
                ${detailRows}
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 0;">
                  <tr>
                    <td>
                      <a href="${escapeHtml(options.ctaUrl)}" style="display:inline-block;padding:11px 18px;border-radius:12px;background-color:#2452F5;color:#FFFFFF;font-size:14px;font-weight:600;line-height:20px;text-decoration:none;">
                        ${escapeHtml(options.ctaLabel)}
                      </a>
                    </td>
                  </tr>
                </table>
                ${
                  options.secondaryNote
                    ? `<p style="margin:18px 0 0;font-size:12px;line-height:18px;color:#5F6470;">${escapeHtml(options.secondaryNote)}</p>`
                    : ""
                }
              </td>
            </tr>
            <tr>
              <td style="padding:16px 8px 0;font-size:12px;line-height:18px;color:#5F6470;text-align:center;">
                ${footerLinksHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendVerificationEmail(
  email: string,
  name: string,
  token: string
): Promise<{ skipped: boolean }> {
  const env = getEnv();
  const baseUrl = env.APP_URL.replace(/\/+$/, "");
  const verifyUrl = `${baseUrl}/verify-email?token=${encodeURIComponent(token)}`;

  return sendEmail({
    toEmail: email,
    toName: name,
    subject: `Verify your ${env.APP_NAME} email`,
    htmlContent: renderEmailShell({
      appName: env.APP_NAME,
      appUrl: baseUrl,
      preheader: `Confirm your email address to activate ${env.APP_NAME} reset alarms.`,
      badgeText: "Email verification",
      badgeBg: "#EEF2FF",
      badgeColor: "#2452F5",
      title: "Confirm your email address",
      lead: `Hi ${name || "there"}, verify this email to finish setting up your ${env.APP_NAME} account and receive quota reset notifications.`,
      details: [
        { label: "Account email", value: email },
        { label: "Link expires", value: "24 hours" },
      ],
      ctaLabel: "Verify email",
      ctaUrl: verifyUrl,
      secondaryNote: "If you did not create an IdleDesk account, you can safely ignore this message.",
    }),
    textContent: `Confirm your email address for ${env.APP_NAME}: ${verifyUrl}\nThis link expires in 24 hours.`,
  });
}

export async function sendPasswordResetEmail(
  email: string,
  name: string,
  token: string
): Promise<{ skipped: boolean }> {
  const env = getEnv();
  const baseUrl = env.APP_URL.replace(/\/+$/, "");
  const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;

  return sendEmail({
    toEmail: email,
    toName: name,
    subject: `Reset your ${env.APP_NAME} password`,
    htmlContent: renderEmailShell({
      appName: env.APP_NAME,
      appUrl: baseUrl,
      preheader: `Reset your ${env.APP_NAME} password within 30 minutes.`,
      badgeText: "Password reset",
      badgeBg: "#FEF3C7",
      badgeColor: "#D97706",
      title: "Reset your password",
      lead: `A password reset was requested for your ${env.APP_NAME} account. Choose a new password using the button below.`,
      details: [
        { label: "Account email", value: email },
        { label: "Link expires", value: "30 minutes" },
      ],
      ctaLabel: "Reset password",
      ctaUrl: resetUrl,
      secondaryNote: "If you did not request a password reset, no changes were made to your account.",
    }),
    textContent: `Reset your ${env.APP_NAME} password: ${resetUrl}\nThis link expires in 30 minutes.`,
  });
}

export interface LimitAlertEmailInput {
  toEmail: string;
  toName?: string;
  agentName: string;
  modelGroup: string;
  windowLabel: string;
  kind: "RESET" | "SOON" | "TODAY";
  resetLocalTime: string;
}

export async function sendLimitAlertEmail(input: LimitAlertEmailInput): Promise<SendEmailResult> {
  const env = getEnv();
  const baseUrl = env.APP_URL.replace(/\/+$/, "");
  const dashboardUrl = `${baseUrl}/dashboard`;
  const settingsUrl = `${baseUrl}/settings`;

  const headline =
    input.kind === "RESET"
      ? `${input.agentName} ${input.modelGroup} ${input.windowLabel} limit reset`
      : input.kind === "SOON"
        ? `${input.agentName} ${input.modelGroup} ${input.windowLabel} resets soon`
        : `${input.agentName} ${input.modelGroup} ${input.windowLabel} resets today`;

  const detailLine =
    input.kind === "RESET"
      ? `Your ${input.agentName} (${input.modelGroup}) ${input.windowLabel} quota has reset and is ready to use.`
      : `Your ${input.agentName} (${input.modelGroup}) ${input.windowLabel} quota is scheduled to reset at ${input.resetLocalTime}.`;

  const badge =
    input.kind === "RESET"
      ? { text: "Ready now", bg: "#DCFCE7", color: "#15803D" }
      : input.kind === "SOON"
        ? { text: "Resets soon", bg: "#FEF3C7", color: "#D97706" }
        : { text: "Resets today", bg: "#EEF2FF", color: "#2452F5" };

  return sendEmail({
    toEmail: input.toEmail,
    toName: input.toName,
    subject: `${env.APP_NAME}: ${headline}`,
    htmlContent: renderEmailShell({
      appName: env.APP_NAME,
      appUrl: baseUrl,
      preheader: detailLine,
      badgeText: badge.text,
      badgeBg: badge.bg,
      badgeColor: badge.color,
      title: headline,
      lead: detailLine,
      details: [
        { label: "Agent", value: input.agentName },
        { label: "Model group", value: input.modelGroup },
        { label: "Window", value: input.windowLabel },
        {
          label: input.kind === "RESET" ? "Reset completed" : "Scheduled reset",
          value: input.resetLocalTime,
        },
      ],
      ctaLabel: "Open Dashboard",
      ctaUrl: dashboardUrl,
      secondaryNote: "Manage alert lead times, quiet hours, or email preferences anytime in Settings.",
      footerLinks: [
        { label: "Dashboard", url: dashboardUrl },
        { label: "Alert settings", url: settingsUrl },
      ],
    }),
    textContent: `${headline}\n\n${detailLine}\n\nAgent: ${input.agentName}\nModel group: ${input.modelGroup}\nWindow: ${input.windowLabel}\nTime: ${input.resetLocalTime}\n\nOpen dashboard: ${dashboardUrl}`,
  });
}

export async function sendTestEmailAlert(
  toEmail: string,
  toName: string,
  timezone: string
): Promise<SendEmailResult> {
  const env = getEnv();
  const baseUrl = env.APP_URL.replace(/\/+$/, "");
  const settingsUrl = `${baseUrl}/settings`;
  const dashboardUrl = `${baseUrl}/dashboard`;

  return sendEmail({
    toEmail,
    toName,
    subject: `${env.APP_NAME}: Email alerts are active`,
    htmlContent: renderEmailShell({
      appName: env.APP_NAME,
      appUrl: baseUrl,
      preheader: `Test alert confirmed for ${toEmail} (${timezone}).`,
      badgeText: "Delivery verified",
      badgeBg: "#DCFCE7",
      badgeColor: "#15803D",
      title: "Your reset alarm emails are working",
      lead: `This confirms ${env.APP_NAME} can deliver limit reset, soon, and today alerts to your inbox via Brevo.`,
      details: [
        { label: "Recipient", value: toEmail },
        { label: "Timezone", value: timezone },
        { label: "Transport", value: "Brevo HTTPS API" },
      ],
      ctaLabel: "Back to Settings",
      ctaUrl: settingsUrl,
      secondaryNote: "You will receive alerts for timers with notifications enabled.",
      footerLinks: [
        { label: "Dashboard", url: dashboardUrl },
        { label: "Settings", url: settingsUrl },
      ],
    }),
    textContent: `${env.APP_NAME} test email\n\nEmail delivery via Brevo HTTPS API is working for ${toEmail} (timezone: ${timezone}).\n\nSettings: ${settingsUrl}`,
  });
}
