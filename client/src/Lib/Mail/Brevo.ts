import { getEnv, isBrevoConfigured } from "@/Lib/Config/Env";

interface SendEmailInput {
  toEmail: string;
  toName?: string;
  subject: string;
  htmlContent: string;
  textContent: string;
}

export async function sendEmail(input: SendEmailInput): Promise<{ skipped: boolean }> {
  if (!isBrevoConfigured()) {
    return { skipped: true };
  }

  const env = getEnv();
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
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

  if (!response.ok) {
    throw new Error(`Brevo request failed with status ${response.status}`);
  }

  return { skipped: false };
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
