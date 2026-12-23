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

export async function sendVerificationEmail(
  email: string,
  name: string,
  token: string
): Promise<{ skipped: boolean }> {
  const env = getEnv();
  const verifyUrl = `${env.APP_URL.replace(/\/+$/, "")}/verify-email?token=${encodeURIComponent(token)}`;
  const appName = escapeHtml(env.APP_NAME);

  return sendEmail({
    toEmail: email,
    toName: name,
    subject: `Verify your ${env.APP_NAME} email`,
    htmlContent: `<p>Confirm your email address for ${appName}.</p><p><a href="${escapeHtml(verifyUrl)}">Verify email</a></p><p>This link expires in 24 hours.</p>`,
    textContent: `Confirm your email address for ${env.APP_NAME}: ${verifyUrl}\nThis link expires in 24 hours.`,
  });
}

export async function sendPasswordResetEmail(
  email: string,
  name: string,
  token: string
): Promise<{ skipped: boolean }> {
  const env = getEnv();
  const resetUrl = `${env.APP_URL.replace(/\/+$/, "")}/reset-password?token=${encodeURIComponent(token)}`;
  const appName = escapeHtml(env.APP_NAME);

  return sendEmail({
    toEmail: email,
    toName: name,
    subject: `Reset your ${env.APP_NAME} password`,
    htmlContent: `<p>A password reset was requested for your ${appName} account.</p><p><a href="${escapeHtml(resetUrl)}">Reset password</a></p><p>This link expires in 30 minutes.</p>`,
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
  const dashboardUrl = `${env.APP_URL.replace(/\/+$/, "")}/dashboard`;
  const appName = escapeHtml(env.APP_NAME);
  const headline =
    input.kind === "RESET"
      ? `${input.agentName} ${input.modelGroup} ${input.windowLabel} limit reset`
      : input.kind === "SOON"
        ? `${input.agentName} ${input.modelGroup} ${input.windowLabel} resets soon`
        : `${input.agentName} ${input.modelGroup} ${input.windowLabel} resets today`;

  const detailLine =
    input.kind === "RESET"
      ? `Your ${input.agentName} (${input.modelGroup}) ${input.windowLabel} quota has reset and is ready to use.`
      : `Your ${input.agentName} (${input.modelGroup}) ${input.windowLabel} quota resets at ${input.resetLocalTime}.`;

  return sendEmail({
    toEmail: input.toEmail,
    toName: input.toName,
    subject: `${env.APP_NAME}: ${headline}`,
    htmlContent: `<div style="font-family:sans-serif;line-height:1.5;color:#101114"><h2 style="margin:0 0 8px">${escapeHtml(headline)}</h2><p style="margin:0 0 16px">${escapeHtml(detailLine)}</p><p style="margin:0 0 16px"><a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;padding:10px 16px;background:#2452f5;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600">Open ${appName} Dashboard</a></p></div>`,
    textContent: `${headline}\n\n${detailLine}\n\nOpen dashboard: ${dashboardUrl}`,
  });
}

export async function sendTestEmailAlert(
  toEmail: string,
  toName: string,
  timezone: string
): Promise<SendEmailResult> {
  const env = getEnv();
  const appName = escapeHtml(env.APP_NAME);
  const settingsUrl = `${env.APP_URL.replace(/\/+$/, "")}/settings`;

  return sendEmail({
    toEmail,
    toName,
    subject: `${env.APP_NAME}: Test alert email`,
    htmlContent: `<div style="font-family:sans-serif;line-height:1.5;color:#101114"><h2 style="margin:0 0 8px">${appName} test email</h2><p style="margin:0 0 12px">Email delivery via Brevo HTTPS API is working for this account (timezone: ${escapeHtml(timezone)}).</p><p style="margin:0"><a href="${escapeHtml(settingsUrl)}">Return to Settings</a></p></div>`,
    textContent: `${env.APP_NAME} test email\n\nEmail delivery via Brevo HTTPS API is working for this account (timezone: ${timezone}).`,
  });
}
