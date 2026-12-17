import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { customerResendBody, QUOTE_FROM } from '../src/lib/email';
import { priceQuote } from '../src/lib/print-pricing';
import {
  buildCalculatorOwnerEmail,
  customerEmailFromQuote,
  escapeHtml,
  publicQuoteAck,
  renderCustomerQuoteEmail,
} from '../src/lib/quote-email';

const QUOTE_URL = 'https://www.lialvaro.com/quotes/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/';
const PHONE = '(310) 904-2655';

function standardQuote() {
  return priceQuote({
    garment: 'tee',
    method: 'dtg',
    sizes: { M: 10 },
    positions: 1,
    placement: 'standard',
    turnaround: 'standard',
    fulfillment: 'pickup',
  });
}

function rushQuote() {
  return priceQuote({
    garment: 'tee',
    method: 'dtg',
    sizes: { M: 20 },
    positions: 1,
    placement: 'standard',
    turnaround: 'rush',
    fulfillment: 'ship',
  });
}

describe('customer quote email', () => {
  it('includes the first name, itemized lines, total, and both links', () => {
    const priced = standardQuote();
    const mail = customerEmailFromQuote({
      firstName: 'Alex',
      summary: ['Making: T-Shirts', 'Color: Black', 'Method: DTG', 'Pieces: 10'],
      quoteUrl: QUOTE_URL,
      priced,
    });
    expect(mail.subject).toBe('Your LiAlvaro quote');
    for (const body of [mail.text, mail.html]) {
      expect(body).toContain('Hi Alex');
      expect(body).toContain('DTG tee, M, 1 position');
      expect(body).toContain('Total');
      expect(body).toContain('Due now');
      expect(body).toContain('Pickup (free)');
      expect(body).toContain(QUOTE_URL);
      expect(body).toContain(PHONE);
    }
    expect(mail.text).toContain('Accept and pay');
    expect(mail.html).toContain('Accept and pay');
    expect(mail.html).toContain('#b84d1f');
    expect(priced.totalCents).toBe(23000);
    expect(mail.text).toContain('$230.00');
  });

  it('includes the rush fee and deposit on a rush quote', () => {
    const priced = rushQuote();
    const mail = renderCustomerQuoteEmail({
      firstName: 'Alex',
      mode: 'priced',
      summary: ['Making: T-Shirts', 'Pieces: 20', 'Turnaround: rush'],
      lines: priced.lines,
      subtotalCents: priced.subtotalCents,
      totalCents: priced.totalCents,
      depositCents: priced.depositCents,
      balanceCents: priced.balanceCents,
      turnaround: priced.turnaroundLabel,
      shippingLabel: priced.shippingLabel,
      quoteUrl: QUOTE_URL,
    });
    expect(mail.text).toContain('Rush turnaround');
    expect(mail.text).toContain('Due now');
    expect(mail.text).toContain('Balance');
    expect(priced.depositCents).toBe(25000);
    expect(priced.totalCents).toBe(50000);
    expect(mail.text).toContain('+25%');
    expect(mail.text).toContain('$100.00');
  });

  it('escapes user-supplied text in HTML', () => {
    const hostile = '<img src=x onerror="alert(1)">';
    const mail = renderCustomerQuoteEmail({
      firstName: hostile,
      mode: 'followup',
      summary: [hostile],
      notes: hostile,
      lines: [],
      subtotalCents: 0,
      totalCents: 0,
      depositCents: 0,
      balanceCents: 0,
      turnaround: '',
      shippingLabel: '',
      quoteUrl: 'https://www.lialvaro.com/quotes/safe/',
    });
    expect(mail.html).not.toContain('<img');
    expect(mail.html).toContain(escapeHtml(hostile));
    expect(mail.text).toContain(hostile);
  });

  it('sends a follow-up email with no prices for a specialty request', () => {
    const mail = customerEmailFromQuote({
      firstName: 'Sam',
      summary: ['Making: Hoodies', 'Positions: specialty'],
      notes: 'Sleeve print',
      quoteUrl: QUOTE_URL,
      priced: null,
    });
    expect(mail.subject).toMatch(/received/i);
    expect(mail.text).toContain('Hi Sam');
    expect(mail.text).toContain('does not include a price');
    expect(mail.text).not.toMatch(/\$\d/);
    expect(mail.html).not.toMatch(/\$\d/);
    expect(mail.html).not.toContain('Accept and pay');
    expect(mail.text).toContain(QUOTE_URL);
    expect(mail.text).toContain(PHONE);
  });
});

describe('quote email delivery metadata', () => {
  it('sets reply-to on the customer payload and keeps the verified from address', () => {
    const body = customerResendBody({
      to: 'alex@example.com',
      subject: 'Your LiAlvaro quote',
      text: 'Hi Alex',
      html: '<p>Hi Alex</p>',
      replyTo: 'owner@lialvaro.com',
    });
    expect(body.from).toBe(QUOTE_FROM);
    expect(body.from).toBe('orders@lialvaro.com');
    expect(body.reply_to).toBe('owner@lialvaro.com');
    expect(body.to).toBe('alex@example.com');
    expect(body.html).toContain('Hi Alex');
  });

  it('puts the customer on reply-to for the owner payload', () => {
    const body = customerResendBody({
      to: 'owner@lialvaro.com',
      subject: 'Priced quote — Alex Rivera',
      text: 'Alex Rivera',
      replyTo: 'alex@example.com',
    });
    expect(body.from).toBe('orders@lialvaro.com');
    expect(body.reply_to).toBe('alex@example.com');
    expect(body.to).toBe('owner@lialvaro.com');
  });

  it('tells the owner when the customer email failed and includes the itemized total', () => {
    const priced = standardQuote();
    const text = buildCalculatorOwnerEmail({
      customerSent: false,
      firstName: 'Alex',
      lastName: 'Rivera',
      email: 'alex@example.com',
      phone: PHONE,
      summary: ['Making: T-Shirts', 'Color: Black'],
      moneyLines: [
        ...priced.lines.map((line) => `${line.label} × ${line.quantity} = $${(line.totalCents / 100).toFixed(2)}`),
        `Total: $${(priced.totalCents / 100).toFixed(2)}`,
        `Deposit due: $${(priced.depositCents / 100).toFixed(2)}`,
        'Quote token: aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      ],
      quoteUrl: QUOTE_URL,
      adminUrl: 'https://www.lialvaro.com/admin/',
      token: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    });
    expect(text).toContain('Customer email FAILED for alex@example.com');
    expect(text).toContain('Total:');
    expect(text).toContain(QUOTE_URL);
    expect(text).toContain('Quote token: aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  });

  it('returns an API ack with no price fields', () => {
    const ack = publicQuoteAck('alex@example.com');
    expect(Object.keys(ack).sort()).toEqual(['message', 'ok', 'redirect']);
    expect(ack.ok).toBe(true);
    expect(ack.redirect.startsWith('/request-quote/thanks/?email=')).toBe(true);
    const encoded = JSON.stringify(ack);
    expect(encoded).not.toMatch(/total|deposit|cents|token|payable|\$/i);
  });
});

describe('committed email samples', () => {
  it('matches the renderer for the standard, rush, and owner samples', () => {
    const standard = customerEmailFromQuote({
      firstName: 'Alex',
      summary: ['Making: T-Shirts', 'Color: Black', 'Method: DTG', 'Pieces: 10', 'Delivery: Pickup'],
      quoteUrl: QUOTE_URL,
      priced: standardQuote(),
    });
    const rush = customerEmailFromQuote({
      firstName: 'Alex',
      summary: ['Making: T-Shirts', 'Color: Black', 'Method: DTG', 'Pieces: 20', 'Turnaround: Rush'],
      quoteUrl: QUOTE_URL,
      priced: rushQuote(),
    });
    const priced = standardQuote();
    const owner = buildCalculatorOwnerEmail({
      customerSent: true,
      firstName: 'Alex',
      lastName: 'Rivera',
      email: 'alex@example.com',
      phone: PHONE,
      summary: ['Making: T-Shirts', 'Color: Black', 'Method: DTG', 'Pieces: 10'],
      moneyLines: [
        ...priced.lines.map((line) => `${line.label} × ${line.quantity} = $${(line.totalCents / 100).toFixed(2)}`),
        `Subtotal: $${(priced.subtotalCents / 100).toFixed(2)}`,
        `Total: $${(priced.totalCents / 100).toFixed(2)}`,
        `Deposit due: $${(priced.depositCents / 100).toFixed(2)}`,
        priced.shippingLabel,
        'Quote token: aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      ],
      quoteUrl: QUOTE_URL,
      adminUrl: 'https://www.lialvaro.com/admin/',
      token: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    });
    if (process.env.WRITE_QUOTE_SAMPLES === '1') {
      mkdirSync('docs/samples', { recursive: true });
      writeFileSync('docs/samples/customer-quote-email.html', standard.html);
      writeFileSync('docs/samples/customer-quote-email.txt', standard.text);
      writeFileSync('docs/samples/customer-quote-email-rush.html', rush.html);
      writeFileSync('docs/samples/customer-quote-email-rush.txt', rush.text);
      writeFileSync('docs/samples/owner-quote-email.txt', owner);
    }
    expect(readFileSync('docs/samples/customer-quote-email.html', 'utf8')).toBe(standard.html);
    expect(readFileSync('docs/samples/customer-quote-email.txt', 'utf8')).toBe(standard.text);
    expect(readFileSync('docs/samples/customer-quote-email-rush.html', 'utf8')).toBe(rush.html);
    expect(readFileSync('docs/samples/customer-quote-email-rush.txt', 'utf8')).toBe(rush.text);
    expect(readFileSync('docs/samples/owner-quote-email.txt', 'utf8')).toBe(owner);
  });
});

describe('rush / Today note in quote emails', () => {
  it('adds the rush and same-day rule only for Rush or Today', async () => {
    const { fastTurnaroundNote, FAST_TURNAROUND_NOTE } = await import('../src/lib/quote-email');
    expect(fastTurnaroundNote('rush')).toBe(FAST_TURNAROUND_NOTE);
    expect(fastTurnaroundNote('same_day')).toBe(FAST_TURNAROUND_NOTE);
    expect(fastTurnaroundNote('standard')).toBe('');
    expect(fastTurnaroundNote(undefined)).toBe('');
    expect(FAST_TURNAROUND_NOTE).toContain('Rush and same-day are DTG or DTF only, up to 24 pieces.');
  });

  it('renders the note in the customer email summary when included', async () => {
    const { renderCustomerQuoteEmail, FAST_TURNAROUND_NOTE } = await import('../src/lib/quote-email');
    const mail = renderCustomerQuoteEmail({
      firstName: 'Test',
      mode: 'followup',
      summary: ['Making: T-Shirts', 'Pieces: 30', FAST_TURNAROUND_NOTE],
      lines: [],
      subtotalCents: 0,
      totalCents: 0,
      depositCents: 0,
      balanceCents: 0,
      turnaround: '',
      shippingLabel: '',
      quoteUrl: 'https://www.lialvaro.com/quotes/x/',
    });
    expect(mail.text).toContain('Rush and same-day are DTG or DTF only, up to 24 pieces.');
    expect(mail.html).toContain('Rush and same-day are DTG or DTF only, up to 24 pieces.');
  });
});

describe('public quote defaults without print method', () => {
  it('defaults a missing print method to DTG and saves an oversized rush request as a manual quote', async () => {
    const { parseCalculatorFields, priceQuote } = await import('../src/lib/print-pricing');
    const parsed = parseCalculatorFields({ garment: 'tee', sizesJson: '{"M":30}', turnaround: 'rush' });
    expect(parsed.error).toBeUndefined();
    expect(parsed.input?.method).toBe('dtg');
    const priced = priceQuote({ ...parsed.input!, fastTurnaroundAsCustomQuote: true });
    expect(priced.needsCustomQuote).toBe(true);
    expect(priced.errors).toEqual([]);
    const strict = priceQuote({ ...parsed.input! });
    expect(strict.ok).toBe(false);
  });
});

describe('customer quote email delayed 5 minutes', () => {
  it('adds scheduled_at only when a schedule time is given', () => {
    const at = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    const scheduled = customerResendBody({ to: 'alex@example.com', subject: 's', text: 't', scheduledAt: at });
    expect(scheduled.scheduled_at).toBe(at);
    const plain = customerResendBody({ to: 'alex@example.com', subject: 's', text: 't' });
    expect('scheduled_at' in plain).toBe(false);
  });

  it('tells the owner the customer email is scheduled, or that it went out right away', () => {
    const base = {
      customerSent: true,
      firstName: 'Alex',
      lastName: 'Rivera',
      email: 'alex@example.com',
      phone: PHONE,
      summary: [],
      moneyLines: [],
      quoteUrl: QUOTE_URL,
      adminUrl: 'https://www.lialvaro.com/admin/',
      token: 'tok',
    };
    expect(buildCalculatorOwnerEmail(base)).toContain('scheduled to go out about 5 minutes');
    expect(buildCalculatorOwnerEmail({ ...base, customerScheduled: false })).toContain('sent right away');
  });
});

describe('sendCustomerQuoteEmail', () => {
  const calls: Array<Record<string, unknown>> = [];
  const realFetch = globalThis.fetch;
  const setup = (responses: boolean[]) => {
    calls.length = 0;
    process.env.RESEND_API_KEY = 'test-key';
    globalThis.fetch = (async (_url: unknown, init?: { body?: string }) => {
      calls.push(JSON.parse(init?.body ?? '{}'));
      const ok = responses.shift() ?? true;
      return new Response(JSON.stringify(ok ? { id: 'x' } : { message: 'no' }), { status: ok ? 200 : 422 });
    }) as typeof fetch;
  };

  it('schedules the customer email about 5 minutes out', async () => {
    setup([true]);
    const { sendCustomerQuoteEmail } = await import('../src/lib/email');
    const before = Date.now();
    const result = await sendCustomerQuoteEmail({ to: 'alex@example.com', subject: 's', text: 't' });
    globalThis.fetch = realFetch;
    expect(result).toEqual({ ok: true, scheduled: true });
    expect(calls).toHaveLength(1);
    const at = Date.parse(String(calls[0].scheduled_at));
    expect(at - before).toBeGreaterThanOrEqual(5 * 60 * 1000 - 1000);
    expect(at - before).toBeLessThanOrEqual(5 * 60 * 1000 + 5000);
  });

  it('falls back to an immediate send when scheduling is rejected', async () => {
    setup([false, true]);
    const { sendCustomerQuoteEmail } = await import('../src/lib/email');
    const result = await sendCustomerQuoteEmail({ to: 'alex@example.com', subject: 's', text: 't' });
    globalThis.fetch = realFetch;
    expect(result).toEqual({ ok: true, scheduled: false });
    expect(calls).toHaveLength(2);
    expect('scheduled_at' in calls[1]).toBe(false);
  });

  it('reports failure when both attempts fail', async () => {
    setup([false, false]);
    const { sendCustomerQuoteEmail } = await import('../src/lib/email');
    const result = await sendCustomerQuoteEmail({ to: 'alex@example.com', subject: 's', text: 't' });
    globalThis.fetch = realFetch;
    expect(result).toEqual({ ok: false, scheduled: false });
  });
});

describe('Polo Shirts size breakdown', () => {
  it('reads sizes_json, orders sizes, and totals the pieces', async () => {
    const { parsePoloSizes } = await import('../src/pages/api/quotes');
    expect(parsePoloSizes('{"XL":4,"M":6,"S":0}')).toEqual({ sizes: { M: 6, XL: 4 }, pieces: 10 });
    expect(parsePoloSizes('{}')).toEqual({ sizes: {}, pieces: 0 });
  });

  it('rejects unreadable size quantities', async () => {
    const { parsePoloSizes } = await import('../src/pages/api/quotes');
    expect(parsePoloSizes('not json')).toHaveProperty('error');
    expect(parsePoloSizes('[1,2]')).toHaveProperty('error');
    expect(parsePoloSizes('{"XXS":3}')).toHaveProperty('error');
    expect(parsePoloSizes('{"M":-2}')).toHaveProperty('error');
  });

  it('lists the polo size breakdown and total in the customer email with the rush note', async () => {
    const { customerEmailFromQuote, fastTurnaroundNote } = await import('../src/lib/quote-email');
    const mail = customerEmailFromQuote({
      firstName: 'Alex',
      summary: ['Making: Polo Shirts', 'Sizes: M × 6, XL × 4', 'Total pieces: 10', 'Timing: Rush 2–3 days', fastTurnaroundNote('rush')],
      quoteUrl: QUOTE_URL,
      priced: null,
    });
    expect(mail.text).toContain('Sizes: M × 6, XL × 4');
    expect(mail.text).toContain('Total pieces: 10');
    expect(mail.text).toContain('Rush and same-day are DTG or DTF only, up to 24 pieces.');
    expect(mail.html).toContain('Sizes: M × 6, XL × 4');
    expect(mail.text).not.toMatch(/\$\d/);
  });
});
