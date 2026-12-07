import nodemailer from "nodemailer";
import { Resend } from "resend";

function parseFromAddress(from) {
  const value = String(from ?? "").trim();
  const match = value.match(/^(.+?)\s*<([^>]+)>$/);

  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }

  return { name: "San Patric", email: value };
}

function isCpanelRelayConfigured() {
  return Boolean(
    process.env.MAIL_RELAY_URL?.trim() && process.env.MAIL_RELAY_SECRET?.trim(),
  );
}

function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim(),
  );
}

function resolveSmtpPort() {
  const port = Number(process.env.SMTP_PORT ?? 465);
  return Number.isFinite(port) && port > 0 ? port : 465;
}

function resolveSmtpSecure(port) {
  const explicit = process.env.SMTP_SECURE?.trim().toLowerCase();
  if (explicit === "true" || explicit === "1") return true;
  if (explicit === "false" || explicit === "0") return false;
  return port === 465;
}

async function sendViaCpanelRelay({ from, to, subject, html, replyTo }) {
  const primaryUrl = process.env.MAIL_RELAY_URL?.trim();
  const fallbackUrl = process.env.MAIL_RELAY_FALLBACK_URL?.trim();
  const secret = process.env.MAIL_RELAY_SECRET?.trim();

  if (!primaryUrl || !secret) {
    return { sent: false, reason: "cpanel_relay_not_configured" };
  }

  const urls = [primaryUrl, fallbackUrl].filter(Boolean);
  let lastError = null;

  for (const baseUrl of urls) {
    try {
      const url = new URL(baseUrl);
      if (!url.searchParams.has("key")) {
        url.searchParams.set("key", secret);
      }

      const response = await fetch(url.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "SanPatricLeadAPI/1.0 (+https://www.alimentosconvenientes.com.mx)",
          Authorization: `Bearer ${secret}`,
          "X-Mail-Relay-Key": secret,
        },
        body: JSON.stringify({ from, to, subject, html, replyTo, secret }),
      });

      const body = await response.text();
      let data;
      try {
        data = JSON.parse(body);
      } catch {
        data = null;
      }

      if (response.ok && data?.success) {
        return { sent: true, provider: "cpanel-relay", via: baseUrl };
      }

      lastError = new Error(`cPanel relay error (${response.status}): ${body.slice(0, 300)}`);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
  }

  throw lastError ?? new Error("cPanel relay unavailable");
}

async function sendViaSmtp({ from, to, subject, html, replyTo }) {
  if (!isSmtpConfigured()) {
    return { sent: false, reason: "smtp_not_configured" };
  }

  const port = resolveSmtpPort();
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST.trim(),
    port,
    secure: resolveSmtpSecure(port),
    auth: {
      user: process.env.SMTP_USER.trim(),
      pass: process.env.SMTP_PASS.trim(),
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  const info = await transporter.sendMail({
    from,
    to: to.join(", "),
    subject,
    html,
    replyTo,
  });

  return { sent: true, id: info.messageId, provider: "smtp" };
}

async function sendViaBrevo({ from, to, subject, html, replyTo }) {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, reason: "brevo_not_configured" };
  }

  const sender = parseFromAddress(from);
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender,
      to: to.map((email) => ({ email })),
      replyTo: replyTo ? { email: replyTo } : undefined,
      subject,
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Brevo error (${response.status}): ${body}`);
  }

  const data = await response.json();
  return { sent: true, id: data.messageId, provider: "brevo" };
}

async function sendViaResend({ from, to, subject, html, replyTo }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, reason: "resend_not_configured" };
  }

  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send({
    from,
    to,
    subject,
    html,
    replyTo,
  });

  if (error) {
    throw new Error(`Resend error: ${error.message ?? JSON.stringify(error)}`);
  }

  return { sent: true, id: data?.id, provider: "resend" };
}

/**
 * Sends transactional email. Provider priority:
 * 1. cPanel mail relay (HTTP → PHP mail() on hosting)
 * 2. SMTP (cPanel / hosting mailbox)
 * 3. Brevo (sender verified by inbox link)
 * 4. Resend (requires a verified sending domain for external recipients)
 */
export async function sendTransactionalEmail({ from, to, subject, html, replyTo }) {
  if (!Array.isArray(to) || to.length === 0) {
    return { sent: false, reason: "email_not_configured" };
  }

  if (isCpanelRelayConfigured()) {
    return sendViaCpanelRelay({ from, to, subject, html, replyTo });
  }

  if (isSmtpConfigured()) {
    return sendViaSmtp({ from, to, subject, html, replyTo });
  }

  if (process.env.BREVO_API_KEY?.trim()) {
    return sendViaBrevo({ from, to, subject, html, replyTo });
  }

  if (process.env.RESEND_API_KEY?.trim()) {
    return sendViaResend({ from, to, subject, html, replyTo });
  }

  return { sent: false, reason: "email_not_configured" };
}
