import { resolveNotificationEmails } from "./notification-emails.mjs";
import { sendTransactionalEmail } from "./send-transactional-email.mjs";

const DEFAULT_QUOTE_FROM = "San Patric Cotizaciones <onboarding@resend.dev>";
const DEFAULT_LANDING_FROM = "San Patric Leads <onboarding@resend.dev>";

function resolveFromAddress(kind) {
  if (kind === "landing") {
    return (
      process.env.LANDING_EMAIL_FROM?.trim() ||
      process.env.EMAIL_FROM?.trim() ||
      process.env.QUOTE_EMAIL_FROM?.trim() ||
      DEFAULT_LANDING_FROM
    );
  }

  return (
    process.env.QUOTE_EMAIL_FROM?.trim() ||
    process.env.EMAIL_FROM?.trim() ||
    DEFAULT_QUOTE_FROM
  );
}

export async function sendQuoteRequestEmail({ subject, html, replyTo }) {
  const to = resolveNotificationEmails(process.env.QUOTE_NOTIFICATION_EMAIL);
  const from = resolveFromAddress("quote");

  return sendTransactionalEmail({ from, to, subject, html, replyTo });
}

export async function sendLandingLeadEmail({ subject, html, replyTo }) {
  const to = resolveNotificationEmails(process.env.LANDING_NOTIFICATION_EMAIL);
  const from = resolveFromAddress("landing");

  return sendTransactionalEmail({ from, to, subject, html, replyTo });
}
