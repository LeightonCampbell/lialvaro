import type { APIRoute } from 'astro';
import {
  csvEscape,
  dateInRange,
  EXPORT_ROW_CAP,
  parseAdminFilters,
  parseQuotePayload,
  quoteFilesFromPayload,
  quoteMatchesPayment,
  quotePaymentInfo,
  textMatchesQuery,
} from '../../../lib/admin';
import { isOwnerEmail, readSession, SESSION_COOKIE } from '../../../lib/auth';
import { getDb } from '../../../lib/db';

export const prerender = false;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

type QuoteRow = {
  id: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  status: string;
  payload_json: string;
  deposit_cents: number;
  total_cents: number;
  public_token: string | null;
  tracking_code: string | null;
  created_at: string;
};

type OrderRow = {
  id: string;
  email: string | null;
  status: string;
  total_cents: number;
  tracking_code: string | null;
  same_day_requested: number;
  stripe_session_id: string | null;
  created_at: string;
};

export const GET: APIRoute = async ({ cookies, url }) => {
  const session = await readSession(cookies.get(SESSION_COOKIE)?.value);
  if (!session) return json({ error: 'Sign in required.' }, 401);
  if (!(await isOwnerEmail(session.email))) return json({ error: 'Owner only.' }, 403);

  const filters = parseAdminFilters(url.searchParams);
  const db = await getDb();
  if (!db) return json({ error: 'Database unavailable.' }, 503);

  const lines: string[] = [];
  let rowCount = 0;

  const includeQuotes = filters.type === 'all' || filters.type === 'quotes';
  const includeOrders = filters.type === 'all' || filters.type === 'orders';

  if (includeQuotes) {
    lines.push(
      [
        'entity',
        'id',
        'created',
        'name',
        'email',
        'phone',
        'status',
        'payment_label',
        'service',
        'pieces',
        'total_cents',
        'deposit_cents',
        'files',
        'public_token',
      ].join(','),
    );

    let quotes: QuoteRow[] = [];
    try {
      quotes =
        (
          await db
            .prepare(
              `SELECT id, email, name, phone, status, payload_json, deposit_cents, total_cents,
                      public_token, tracking_code, created_at
               FROM quotes ORDER BY created_at DESC LIMIT ?`,
            )
            .bind(EXPORT_ROW_CAP)
            .all<QuoteRow>()
        ).results ?? [];
    } catch {
      quotes = [];
    }

    for (const quote of quotes) {
      if (rowCount >= EXPORT_ROW_CAP) break;
      if (filters.status && quote.status !== filters.status) continue;
      if (!quoteMatchesPayment(quote.status, filters.payment)) continue;
      if (!dateInRange(quote.created_at, filters.from, filters.to)) continue;
      const payload = parseQuotePayload(quote.payload_json);
      if (
        !textMatchesQuery(
          filters.q,
          quote.id,
          quote.email,
          quote.name,
          quote.phone,
          quote.public_token,
          quote.tracking_code,
          payload.service,
        )
      ) {
        continue;
      }
      const payment = quotePaymentInfo(quote.status, quote.total_cents, quote.deposit_cents);
      const files = quoteFilesFromPayload(payload)
        .map((file) => file.name)
        .join('; ');
      lines.push(
        [
          csvEscape('quote'),
          csvEscape(quote.id),
          csvEscape(quote.created_at),
          csvEscape(quote.name),
          csvEscape(quote.email),
          csvEscape(quote.phone),
          csvEscape(quote.status),
          csvEscape(payment.label),
          csvEscape(payload.service),
          csvEscape(payload.pieces ?? payload.piecesRange ?? ''),
          csvEscape(quote.total_cents),
          csvEscape(quote.deposit_cents),
          csvEscape(files),
          csvEscape(quote.public_token),
        ].join(','),
      );
      rowCount += 1;
    }
  }

  if (includeOrders) {
    if (includeQuotes) lines.push('');
    lines.push(
      [
        'entity',
        'id',
        'created',
        'email',
        'status',
        'total_cents',
        'tracking_code',
        'same_day',
        'stripe_session_id',
      ].join(','),
    );

    const orders =
      (
        await db
          .prepare(
            `SELECT id, email, status, total_cents, tracking_code, same_day_requested,
                    stripe_session_id, created_at
             FROM orders ORDER BY created_at DESC LIMIT ?`,
          )
          .bind(EXPORT_ROW_CAP)
          .all<OrderRow>()
      ).results ?? [];

    for (const order of orders) {
      if (rowCount >= EXPORT_ROW_CAP) break;
      if (filters.status && order.status !== filters.status) continue;
      if (!dateInRange(order.created_at, filters.from, filters.to)) continue;
      if (
        !textMatchesQuery(filters.q, order.id, order.email, order.tracking_code, order.stripe_session_id)
      ) {
        continue;
      }
      lines.push(
        [
          csvEscape('order'),
          csvEscape(order.id),
          csvEscape(order.created_at),
          csvEscape(order.email),
          csvEscape(order.status),
          csvEscape(order.total_cents),
          csvEscape(order.tracking_code),
          csvEscape(order.same_day_requested ? 'yes' : 'no'),
          csvEscape(order.stripe_session_id),
        ].join(','),
      );
      rowCount += 1;
    }
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `lialvaro-admin-${filters.type}-${stamp}.csv`;
  return new Response(lines.join('\n') + '\n', {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
};
