import { getAppEnv } from './env';
import { customerResendBody, QUOTE_FROM } from './quote-email';

export type EmailAttachment = {
  filename: string;
  content: string;
  content_type?: string;
};

export async function sendOwnerEmail(opts: {
  subject: string;
  text: string;
  attachments?: EmailAttachment[];
  replyTo?: string;
}): Promise<boolean> {
  const env = await getAppEnv();
  if (!env.RESEND_API_KEY || !env.ORDER_NOTIFICATION_EMAIL) return false;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(
      customerResendBody({
        to: env.ORDER_NOTIFICATION_EMAIL,
        subject: opts.subject,
        text: opts.text,
        replyTo: opts.replyTo,
        attachments: opts.attachments?.length ? opts.attachments : undefined,
      }),
    ),
  });
  return res.ok;
}

export async function sendCustomerEmail(opts: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  /** ISO 8601 time. Resend holds the email and delivers it then. */
  scheduledAt?: string;
}): Promise<boolean> {
  const env = await getAppEnv();
  if (!env.RESEND_API_KEY) return false;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(
      customerResendBody({
        to: opts.to,
        subject: opts.subject,
        text: opts.text,
        html: opts.html,
        replyTo: opts.replyTo ?? env.ORDER_NOTIFICATION_EMAIL,
        scheduledAt: opts.scheduledAt,
      }),
    ),
  });
  return res.ok;
}

export { QUOTE_FROM, customerResendBody };

/** Customer quote emails go out this long after the request arrives. */
export const CUSTOMER_QUOTE_DELAY_MS = 5 * 60 * 1000;

export type CustomerQuoteDelivery = {
  /** True when Resend accepted the email (scheduled or sent right away). */
  ok: boolean;
  /** True when Resend accepted it as a scheduled email. */
  scheduled: boolean;
};

/**
 * Schedule the customer quote email for 5 minutes after the request.
 * If Resend rejects the scheduled send, fall back to sending it immediately so
 * the customer still gets the quote. Never throws.
 */
export async function sendCustomerQuoteEmail(
  opts: { to: string; subject: string; text: string; html?: string; replyTo?: string },
  delayMs = CUSTOMER_QUOTE_DELAY_MS,
): Promise<CustomerQuoteDelivery> {
  const scheduledAt = new Date(Date.now() + delayMs).toISOString();
  try {
    if (await sendCustomerEmail({ ...opts, scheduledAt })) return { ok: true, scheduled: true };
  } catch {
    // fall through to the immediate send
  }
  try {
    return { ok: await sendCustomerEmail(opts), scheduled: false };
  } catch {
    return { ok: false, scheduled: false };
  }
}
