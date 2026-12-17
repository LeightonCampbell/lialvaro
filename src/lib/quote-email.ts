import site from '../data/site.json';
import type { PriceLine, PriceResult } from './print-pricing';
import { formatUsd } from './pricing';

export const QUOTE_FROM = 'orders@lialvaro.com';

const BRAND = {
  name: site.brand,
  phone: site.phone,
  phoneHref: 'tel:3109042655',
  red: '#b84d1f',
  ink: '#111111',
  muted: '#5a5a55',
  canvas: '#f7f7f8',
  white: '#ffffff',
  line: '#e5e5ea',
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Shown in quote emails when the customer asked for Rush or Today ("same_day"). */
export const FAST_TURNAROUND_NOTE =
  'Note: Rush and same-day are DTG or DTF only, up to 24 pieces. We’ll confirm timing and pricing with you by email.';

/** Rush/same-day rule note for quote emails; empty for standard or unknown choices. */
export function fastTurnaroundNote(turnaround: string | undefined): string {
  const value = (turnaround ?? '').trim().toLowerCase();
  return value === 'rush' || value === 'same_day' || value === 'same-day' ? FAST_TURNAROUND_NOTE : '';
}

export type QuoteEmailMode = 'priced' | 'followup';

export type CustomerQuoteEmailInput = {
  firstName: string;
  mode: QuoteEmailMode;
  summary: string[];
  lines: PriceLine[];
  subtotalCents: number;
  totalCents: number;
  depositCents: number;
  balanceCents: number;
  turnaround: string;
  shippingLabel: string;
  quoteUrl: string;
  notes?: string;
};

export type RenderedEmail = {
  subject: string;
  text: string;
  html: string;
};

function moneyRows(input: CustomerQuoteEmailInput): string[] {
  if (input.mode !== 'priced') return [];
  const rows = input.lines.map(
    (line) => `${line.label} × ${line.quantity} = ${formatUsd(line.totalCents)}`,
  );
  rows.push(`Subtotal: ${formatUsd(input.subtotalCents)}`);
  rows.push(`Total: ${formatUsd(input.totalCents)}`);
  rows.push(`Due now: ${formatUsd(input.depositCents)}`);
  if (input.balanceCents > 0) rows.push(`Balance: ${formatUsd(input.balanceCents)}`);
  if (input.turnaround) rows.push(`Turnaround: ${input.turnaround}`);
  if (input.shippingLabel) rows.push(input.shippingLabel);
  return rows;
}

export function renderCustomerQuoteEmail(input: CustomerQuoteEmailInput): RenderedEmail {
  const first = input.firstName.trim() || 'there';
  const priced = input.mode === 'priced';
  const subject = priced ? 'Your LiAlvaro quote' : 'We received your LiAlvaro request';
  const intro = priced
    ? 'Here is the itemized quote for what you asked for. Nothing is charged until you accept it.'
    : "We received your request. A person on our team will follow up with pricing. This email does not include a price.";
  const money = moneyRows(input);
  const summary = input.summary.filter(Boolean);
  const text = [
    `Hi ${first},`,
    '',
    intro,
    '',
    'What you asked for:',
    ...summary.map((line) => `- ${line}`),
    ...(input.notes ? ['', `Notes: ${input.notes}`] : []),
    ...(money.length ? ['', ...money] : []),
    '',
    `View your quote: ${input.quoteUrl}`,
    ...(priced ? [`Accept and pay: ${input.quoteUrl}`] : []),
    '',
    `Questions? Reply to this email or call ${BRAND.phone}.`,
    BRAND.name,
    'Los Angeles',
  ].join('\n');

  const summaryHtml = summary
    .map((line) => `<li style="margin:0 0 6px;">${escapeHtml(line)}</li>`)
    .join('');
  const moneyHtml = priced
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-collapse:collapse;">
        ${input.lines
          .map(
            (line) => `<tr>
              <td style="padding:8px 0;border-bottom:1px solid ${BRAND.line};color:${BRAND.ink};font-size:15px;">${escapeHtml(line.label)} × ${line.quantity}</td>
              <td style="padding:8px 0;border-bottom:1px solid ${BRAND.line};color:${BRAND.ink};font-size:15px;text-align:right;white-space:nowrap;">${escapeHtml(formatUsd(line.totalCents))}</td>
            </tr>`,
          )
          .join('')}
        <tr><td style="padding:10px 0 4px;font-weight:700;">Subtotal</td><td style="padding:10px 0 4px;text-align:right;font-weight:700;">${escapeHtml(formatUsd(input.subtotalCents))}</td></tr>
        <tr><td style="padding:4px 0;font-weight:700;">Total</td><td style="padding:4px 0;text-align:right;font-weight:700;">${escapeHtml(formatUsd(input.totalCents))}</td></tr>
        <tr><td style="padding:4px 0;font-weight:700;">Due now</td><td style="padding:4px 0;text-align:right;font-weight:700;">${escapeHtml(formatUsd(input.depositCents))}</td></tr>
        ${
          input.balanceCents > 0
            ? `<tr><td style="padding:4px 0;">Balance</td><td style="padding:4px 0;text-align:right;">${escapeHtml(formatUsd(input.balanceCents))}</td></tr>`
            : ''
        }
      </table>
      <p style="margin:0 0 8px;color:${BRAND.muted};font-size:14px;">${escapeHtml(input.turnaround)}</p>
      <p style="margin:0 0 16px;color:${BRAND.muted};font-size:14px;">${escapeHtml(input.shippingLabel)}</p>`
    : '';
  const payButton = priced
    ? `<a href="${escapeHtml(input.quoteUrl)}" style="display:inline-block;margin:8px 8px 0 0;padding:12px 18px;background:${BRAND.white};color:${BRAND.red};border:2px solid ${BRAND.red};border-radius:999px;font-weight:700;text-decoration:none;">Accept and pay</a>`
    : '';
  const notesHtml = input.notes
    ? `<p style="margin:12px 0 0;color:${BRAND.ink};font-size:15px;"><strong>Notes:</strong> ${escapeHtml(input.notes)}</p>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:${BRAND.canvas};color:${BRAND.ink};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.canvas};padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${BRAND.white};border-radius:16px;overflow:hidden;font-family:Poppins,Arial,Helvetica,sans-serif;">
        <tr><td style="background:${BRAND.red};color:${BRAND.white};padding:22px 24px;">
          <div style="font-size:22px;font-weight:700;letter-spacing:-0.03em;">LiAlvaro</div>
          <div style="font-size:13px;opacity:0.92;margin-top:4px;">T-Shirt Printing · Los Angeles</div>
        </td></tr>
        <tr><td style="padding:24px;">
          <p style="margin:0 0 12px;font-size:18px;font-weight:700;">Hi ${escapeHtml(first)},</p>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:${BRAND.ink};">${escapeHtml(intro)}</p>
          <p style="margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${BRAND.red};">What you asked for</p>
          <ul style="margin:0;padding-left:18px;color:${BRAND.ink};font-size:15px;line-height:1.45;">${summaryHtml}</ul>
          ${notesHtml}
          ${moneyHtml}
          <p style="margin:18px 0 0;">
            <a href="${escapeHtml(input.quoteUrl)}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 18px;background:${BRAND.red};color:${BRAND.white};border-radius:999px;font-weight:700;text-decoration:none;">View your quote</a>
            ${payButton}
          </p>
          <p style="margin:18px 0 0;font-size:14px;line-height:1.5;color:${BRAND.muted};">Questions? Reply to this email or call <a href="${BRAND.phoneHref}" style="color:${BRAND.red};font-weight:700;text-decoration:none;">${escapeHtml(BRAND.phone)}</a>.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

export function customerEmailFromQuote(opts: {
  firstName: string;
  summary: string[];
  notes?: string;
  quoteUrl: string;
  priced: PriceResult | null;
}): RenderedEmail {
  const priced = opts.priced && opts.priced.ok && !opts.priced.needsCustomQuote ? opts.priced : null;
  return renderCustomerQuoteEmail({
    firstName: opts.firstName,
    mode: priced ? 'priced' : 'followup',
    summary: opts.summary,
    notes: opts.notes,
    lines: priced?.lines ?? [],
    subtotalCents: priced?.subtotalCents ?? 0,
    totalCents: priced?.totalCents ?? 0,
    depositCents: priced?.depositCents ?? 0,
    balanceCents: priced?.balanceCents ?? 0,
    turnaround: priced?.turnaroundLabel ?? '',
    shippingLabel: priced?.shippingLabel ?? '',
    quoteUrl: opts.quoteUrl,
  });
}

export function buildCalculatorOwnerEmail(opts: {
  customerSent: boolean;
  /** False when the scheduled send was rejected and the email went out immediately. */
  customerScheduled?: boolean;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  summary: string[];
  notes?: string;
  moneyLines: string[];
  quoteUrl: string;
  adminUrl: string;
  token: string;
}): string {
  return [
    opts.customerSent
      ? opts.customerScheduled === false
        ? 'Customer quote email was sent right away (scheduling was not accepted).'
        : 'Customer quote email is scheduled to go out about 5 minutes after this request.'
      : `Customer email FAILED for ${opts.email}. The quote was saved. Send the quote manually: ${opts.quoteUrl}`,
    `${opts.firstName} ${opts.lastName}`,
    opts.email,
    opts.phone,
    ...opts.summary,
    opts.notes ? `Notes: ${opts.notes}` : '',
    '',
    ...opts.moneyLines.filter(Boolean),
    opts.moneyLines.some((line) => line.startsWith('Quote token:')) ? '' : `Quote token: ${opts.token}`,
    '',
    `Customer page: ${opts.quoteUrl}`,
    `Admin: ${opts.adminUrl}`,
  ]
    .filter((line) => line !== '')
    .join('\n');
}

export function publicQuoteAck(email: string, emailed = true): { ok: true; message: string; redirect: string } {
  const address = encodeURIComponent(email.slice(0, 200));
  return {
    ok: true,
    message: emailed
      ? 'Your quote was emailed. Please check your inbox and spam folder.'
      : 'We saved your request. If an email does not arrive, please call us.',
    redirect: `/request-quote/thanks/?email=${address}${emailed ? '' : '&sent=0'}`,
  };
}

export type ResendBody = {
  from: string;
  to: string;
  subject: string;
  text: string;
  html?: string;
  reply_to?: string;
  attachments?: unknown;
  scheduled_at?: string;
};

export function customerResendBody(opts: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  attachments?: unknown;
  scheduledAt?: string;
}): ResendBody {
  return {
    from: QUOTE_FROM,
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    ...(opts.html ? { html: opts.html } : {}),
    ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
    ...(opts.attachments ? { attachments: opts.attachments } : {}),
    ...(opts.scheduledAt ? { scheduled_at: opts.scheduledAt } : {}),
  };
}
