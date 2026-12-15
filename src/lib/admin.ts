import { amountDueCents } from './quotes';

export type AdminEntityType = 'quotes' | 'orders' | 'all';
export type AdminPaymentFilter = 'all' | 'unpaid' | 'awaiting' | 'paid' | 'canceled';

export type AdminFilters = {
  q: string;
  type: AdminEntityType;
  status: string;
  payment: AdminPaymentFilter;
  from: string;
  to: string;
};

export type QuoteFileMeta = {
  name: string;
  size: number;
  emailed: boolean;
};

export type QuotePayload = {
  service?: string;
  designTypes?: string[];
  projectDescription?: string;
  pieces?: number;
  piecesRange?: string;
  timing?: string;
  needByDate?: string;
  colors?: string;
  providingBlanks?: boolean | null;
  material?: string;
  notes?: string;
  files?: { name?: string; size?: number; type?: string; emailed?: boolean }[];
  filesEmailed?: string[];
  filesSkippedForSize?: string[];
  calculatorInput?: {
    garment?: string;
    method?: string;
    positions?: number;
    placement?: string;
    turnaround?: string;
    fulfillment?: string;
    artFee?: boolean;
    customerSupplied?: boolean;
  };
  adminWaiveScreenSetup?: boolean;
  pricing?: {
    needsCustomQuote?: boolean;
    shippingLabel?: string;
    turnaround?: string;
    warnings?: string[];
    totalCents?: number;
    depositCents?: number;
    balanceCents?: number;
  };
};

export type QuotePaymentInfo = {
  key: 'unpaid' | 'awaiting' | 'paid' | 'canceled';
  label: string;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseAdminFilters(searchParams: URLSearchParams): AdminFilters {
  const typeRaw = searchParams.get('type') ?? 'all';
  const type: AdminEntityType =
    typeRaw === 'quotes' || typeRaw === 'orders' || typeRaw === 'all' ? typeRaw : 'all';
  const paymentRaw = searchParams.get('payment') ?? 'all';
  const payment: AdminPaymentFilter =
    paymentRaw === 'unpaid' ||
    paymentRaw === 'awaiting' ||
    paymentRaw === 'paid' ||
    paymentRaw === 'canceled' ||
    paymentRaw === 'all'
      ? paymentRaw
      : 'all';
  const from = searchParams.get('from') ?? '';
  const to = searchParams.get('to') ?? '';
  return {
    q: (searchParams.get('q') ?? '').trim().slice(0, 200),
    type,
    status: (searchParams.get('status') ?? '').trim().slice(0, 40),
    payment,
    from: DATE_RE.test(from) ? from : '',
    to: DATE_RE.test(to) ? to : '',
  };
}

export function filtersToQuery(filters: AdminFilters, extra: Record<string, string> = {}): string {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.type && filters.type !== 'all') params.set('type', filters.type);
  if (filters.status) params.set('status', filters.status);
  if (filters.payment && filters.payment !== 'all') params.set('payment', filters.payment);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  for (const [key, value] of Object.entries(extra)) {
    if (value) params.set(key, value);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function parseQuotePayload(raw: string | null | undefined): QuotePayload {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as QuotePayload;
  } catch {
    return {};
  }
}

export function quoteFilesFromPayload(payload: QuotePayload): QuoteFileMeta[] {
  const emailedSet = new Set((payload.filesEmailed ?? []).map((name) => name.toLowerCase()));
  const files = payload.files ?? [];
  if (!files.length && payload.filesEmailed?.length) {
    return payload.filesEmailed.map((name) => ({ name, size: 0, emailed: true }));
  }
  return files
    .map((file) => {
      const name = String(file.name ?? '').trim();
      if (!name) return null;
      const emailed =
        Boolean(file.emailed) || emailedSet.has(name.toLowerCase()) || (payload.filesEmailed?.length ?? 0) > 0;
      return {
        name,
        size: Number(file.size) || 0,
        emailed,
      };
    })
    .filter((file): file is QuoteFileMeta => Boolean(file));
}

export function quotePaymentInfo(status: string, totalCents: number, depositCents: number): QuotePaymentInfo {
  if (status === 'canceled') return { key: 'canceled', label: 'Canceled' };
  if (status === 'paid' || status === 'tracked' || status === 'delivered') {
    return { key: 'paid', label: 'Paid' };
  }
  if (status === 'quoted') {
    const due = amountDueCents(totalCents, depositCents);
    return {
      key: 'awaiting',
      label: due > 0 ? `Awaiting payment` : 'Awaiting payment',
    };
  }
  return { key: 'unpaid', label: 'Not priced' };
}

export function quoteMatchesPayment(status: string, payment: AdminPaymentFilter): boolean {
  if (payment === 'all') return true;
  const info = quotePaymentInfo(status, 0, 0);
  return info.key === payment;
}

export function quoteSummary(payload: QuotePayload): string {
  const parts = [
    payload.service,
    payload.designTypes?.length ? payload.designTypes.join(', ') : '',
    payload.pieces ? `${payload.pieces} pcs` : '',
    payload.piecesRange ? `range ${payload.piecesRange}` : '',
  ].filter(Boolean);
  return parts.join(' · ') || 'Quote request';
}

export function formatBytes(size: number): string {
  if (!Number.isFinite(size) || size <= 0) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function csvEscape(value: unknown): string {
  const text = String(value ?? '');
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function dateInRange(iso: string | null | undefined, from: string, to: string): boolean {
  if (!iso) return !from && !to;
  const day = iso.slice(0, 10);
  if (from && day < from) return false;
  if (to && day > to) return false;
  return true;
}

export function textMatchesQuery(
  q: string,
  ...parts: Array<string | number | null | undefined>
): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return parts.some((part) => String(part ?? '').toLowerCase().includes(needle));
}

export const ORDER_STATUSES = [
  'pending_payment',
  'paid',
  'in_production',
  'needs_attention',
  'fulfilled',
  'canceled',
] as const;

export const QUOTE_STATUS_FILTERS = ['open', 'quoted', 'paid', 'tracked', 'delivered', 'canceled'] as const;

export const EXPORT_ROW_CAP = 2000;
