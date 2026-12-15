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
      }),
    ),
  });
  return res.ok;
}

export { QUOTE_FROM, customerResendBody };
