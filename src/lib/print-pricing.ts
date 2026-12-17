import { PRINT_PRICING, type BlankGarment, type PrintMethod } from '../data/print-pricing';

export type Garment = BlankGarment;
export type Method = PrintMethod;
export type Turnaround = 'standard' | 'rush' | 'same_day';
export type Fulfillment = 'ship' | 'pickup';
export type Placement = 'standard' | 'specialty';

export const SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'] as const;
export type ApparelSize = (typeof SIZES)[number];

/** Size steps (2XL, 3XL-5XL) apply to garments we supply. */
export const SIZE_UPCHARGE_ON_CUSTOMER_SUPPLIED = PRINT_PRICING.sizeUpchargeOnCustomerSupplied;
export const STANDARD_DEPOSIT_BPS = PRINT_PRICING.standardDepositBps;
export const DESIGN_STUDIO_METHOD: Method = PRINT_PRICING.designStudioMethod;
/** Caps are not on the owner price list. Design Studio keeps the catalog price. */
export const STUDIO_CAP_PRICING = 'catalog' as const;

const SIZE_SET = new Set<string>(SIZES);
export const GARMENT_ORDER = ['tee', 'longsleeve', 'sweater', 'hoodie'] as const;
const GARMENTS = new Set<string>(GARMENT_ORDER);
const METHODS = new Set<string>(['dtf', 'dtg', 'screen']);

export type SizeMap = Partial<Record<ApparelSize, number>>;

export type QuoteInput = {
  garment: Garment;
  method: Method;
  sizes: SizeMap;
  positions?: number;
  placement?: Placement;
  colorsPerPosition?: number[];
  artFee?: boolean;
  customerSupplied?: boolean;
  turnaround?: Turnaround;
  fulfillment?: Fulfillment;
  /**
   * Repeat-order screen setup waiver. Public quote requests must leave this
   * false. Only the owner admin action may set it.
   */
  waiveScreenSetup?: boolean;
  /**
   * Public quote form: a rush or same-day ("Today") request over the price list's
   * piece limit is saved as a manual quote instead of being rejected, so the lead is kept.
   */
  fastTurnaroundAsCustomQuote?: boolean;
};

export type PriceLine = {
  code: string;
  label: string;
  quantity: number;
  unitCents: number;
  totalCents: number;
};

export type PriceResult = {
  ok: boolean;
  needsCustomQuote: boolean;
  payable: boolean;
  errors: string[];
  warnings: string[];
  lines: PriceLine[];
  subtotalCents: number;
  totalCents: number;
  depositCents: number;
  balanceCents: number;
  depositBps: number;
  turnaround: Turnaround;
  turnaroundLabel: string;
  shippingLabel: string;
  pieceCount: number;
  method: Method | null;
  garment: Garment | null;
};

export type CalculatorFields = {
  garment?: string;
  color?: string;
  sizesJson?: string;
  method?: string;
  positions?: string;
  placement?: string;
  colorsPerPosition?: string;
  artFee?: string;
  customerSupplied?: string;
  turnaround?: string;
  fulfillment?: string;
};

const METHOD_LABEL: Record<Method, string> = {
  dtf: 'DTF',
  dtg: 'DTG',
  screen: 'Silkscreen',
};

const GARMENT_LABEL: Record<Garment, string> = {
  tee: 'tee',
  longsleeve: 'long sleeve (Gildan 5400)',
  sweater: 'crewneck sweatshirt (Gildan 18000)',
  hoodie: 'hoodie',
};

/** 3XL, 4XL and 5XL share the larger size step. */
export function isBigSize(size: string): boolean {
  return /^(?:3|4|5)XL$/i.test(size.trim());
}

/** Size step in cents over the S-XL price: 2XL, then 3XL-5XL. */
export function sizeUpchargeCents(size: string): number {
  return PRINT_PRICING.sizeUpchargeCents[size.trim().toUpperCase()] ?? 0;
}

export function blankUnitCents(garment: Garment, size: string): number {
  return PRINT_PRICING.blankCents[garment] + sizeUpchargeCents(size);
}

export function tierFor(method: Method, pieces: number) {
  const qty = Math.floor(pieces);
  return PRINT_PRICING.tiers[method].find((tier) => qty >= tier.min && (tier.max == null || qty <= tier.max));
}

export function tierLabel(tier: { min: number; max: number | null }): string {
  if (tier.max == null) return `${tier.min}+`;
  return `${tier.min}–${tier.max}`;
}

/** All-in garment price for the tier (S-XL, one print position, one ink color). */
export function tierGarmentCents(tier: { unitCents: Record<string, number> }, garment: Garment): number {
  return tier.unitCents[garment];
}

/** Print-only rate for a customer-supplied garment: the tee price minus the supplied discount. */
export function suppliedUnitCents(tier: { unitCents: Record<string, number> }): number {
  return tier.unitCents.tee - PRINT_PRICING.customerSuppliedDiscountCents;
}

function sizeStepApplies(customerSupplied: boolean | undefined): boolean {
  return !customerSupplied || SIZE_UPCHARGE_ON_CUSTOMER_SUPPLIED;
}

export function printedUnitCents(input: {
  garment: Garment;
  method: Method;
  totalPieces: number;
  size: string;
  positions: number;
  customerSupplied?: boolean;
}): number | null {
  if (!isKnownSize(input.size) || input.positions < 1 || input.positions > 2) return null;
  const tier = tierFor(input.method, input.totalPieces);
  if (!tier) return null;
  let cents = input.customerSupplied ? suppliedUnitCents(tier) : tierGarmentCents(tier, input.garment);
  if (input.positions >= 2) cents += tier.secondCents;
  if (sizeStepApplies(input.customerSupplied)) cents += sizeUpchargeCents(input.size);
  return cents;
}

function isKnownSize(size: string): boolean {
  return SIZE_SET.has(size.trim().toUpperCase());
}

function emptyResult(partial: Partial<PriceResult> = {}): PriceResult {
  return {
    ok: false,
    needsCustomQuote: false,
    payable: false,
    errors: [],
    warnings: [],
    lines: [],
    subtotalCents: 0,
    totalCents: 0,
    depositCents: 0,
    balanceCents: 0,
    depositBps: STANDARD_DEPOSIT_BPS,
    turnaround: 'standard',
    turnaroundLabel: PRINT_PRICING.standardTurnaround,
    shippingLabel: 'Shipping calculated at fulfillment',
    pieceCount: 0,
    method: null,
    garment: null,
    ...partial,
  };
}

function line(code: string, label: string, quantity: number, unitCents: number): PriceLine {
  return { code, label, quantity, unitCents, totalCents: quantity * unitCents };
}

function pct(bps: number): string {
  return `${Math.round(bps / 100)}%`;
}

function usdWhole(cents: number): string {
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

/** Rush and same-day are a percentage of the order (art fee excluded) with a minimum. */
export function turnaroundFeeCents(kind: 'rush' | 'same_day', orderCents: number): number {
  const rule = kind === 'rush' ? PRINT_PRICING.rush : PRINT_PRICING.sameDay;
  return Math.max(rule.minCents, Math.round((Math.max(0, orderCents) * rule.percentBps) / 10000));
}

export function turnaroundFeeLabel(kind: 'rush' | 'same_day'): string {
  const rule = kind === 'rush' ? PRINT_PRICING.rush : PRINT_PRICING.sameDay;
  const name = kind === 'rush' ? `Rush turnaround (${rule.label}` : 'Same-day turnaround (';
  return `${name}${kind === 'rush' ? ', ' : ''}+${pct(rule.percentBps)}, ${usdWhole(rule.minCents)} minimum)`;
}

function shippingLabel(fulfillment: Fulfillment): string {
  return fulfillment === 'pickup' ? 'Pickup (free)' : 'Shipping calculated at fulfillment';
}

function normalizeSizes(raw: SizeMap | Record<string, unknown>): {
  sizes: SizeMap;
  unknown: string[];
  invalid: boolean;
} {
  const sizes: SizeMap = {};
  const unknown: string[] = [];
  for (const [key, value] of Object.entries(raw ?? {})) {
    if (value == null || value === '') continue;
    const qty = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(qty) || qty === 0) {
      if (value !== 0 && value !== '0') return { sizes: {}, unknown: [], invalid: true };
      continue;
    }
    const size = key.trim().toUpperCase();
    if (!Number.isInteger(qty) || qty < 0) return { sizes: {}, unknown: [], invalid: true };
    if (!SIZE_SET.has(size)) {
      unknown.push(size || key);
      continue;
    }
    sizes[size as ApparelSize] = qty;
  }
  return { sizes, unknown, invalid: false };
}

function pieceCount(sizes: SizeMap): number {
  return SIZES.reduce((sum, size) => sum + (sizes[size] ?? 0), 0);
}

function finish(
  base: PriceResult,
  lines: PriceLine[],
  turnaround: Turnaround,
  depositBps: number,
): PriceResult {
  const subtotalCents = lines
    .filter((entry) => entry.code !== 'rush' && entry.code !== 'same_day')
    .reduce((sum, entry) => sum + entry.totalCents, 0);
  const totalCents = lines.reduce((sum, entry) => sum + entry.totalCents, 0);
  const depositCents = Math.max(0, Math.round((totalCents * depositBps) / 10000));
  const balanceCents = totalCents - depositCents;
  const payable = totalCents >= 50 && depositCents >= 50;
  return {
    ...base,
    ok: true,
    payable,
    lines,
    subtotalCents,
    totalCents,
    depositCents,
    balanceCents,
    depositBps,
    turnaround,
  };
}

export function priceQuote(input: QuoteInput): PriceResult {
  const garment = input.garment;
  const method = input.method;
  const placement: Placement = input.placement === 'specialty' ? 'specialty' : 'standard';
  const positions = Math.floor(Number(input.positions ?? 1));
  const turnaround: Turnaround =
    input.turnaround === 'rush' || input.turnaround === 'same_day' ? input.turnaround : 'standard';
  const fulfillment: Fulfillment = input.fulfillment === 'pickup' ? 'pickup' : 'ship';
  const { sizes, unknown, invalid } = normalizeSizes(input.sizes ?? {});
  const pieces = pieceCount(sizes);

  const base = emptyResult({
    method,
    garment,
    pieceCount: pieces,
    turnaround,
    turnaroundLabel:
      turnaround === 'rush'
        ? PRINT_PRICING.rush.label
        : turnaround === 'same_day'
          ? PRINT_PRICING.sameDay.label
          : PRINT_PRICING.standardTurnaround,
    shippingLabel: shippingLabel(fulfillment),
  });

  if (!GARMENTS.has(garment) || !METHODS.has(method)) {
    return { ...base, errors: ['Choose a garment and a print method.'] };
  }
  if (invalid) return { ...base, errors: ['Quantities must be whole numbers.'] };
  if (pieces < 1 && unknown.length === 0 && placement !== 'specialty' && positions <= 2) {
    return { ...base, errors: ['Enter a quantity for at least one size.'] };
  }
  if (unknown.length || positions > 2 || placement === 'specialty') {
    if (pieces < 1 && unknown.length === 0) {
      return { ...base, errors: ['Enter a quantity for at least one size.'] };
    }
    return {
      ...base,
      needsCustomQuote: true,
      warnings: ['This needs a custom quote. We’ll contact you with pricing.'],
    };
  }
  if (!Number.isInteger(positions) || positions < 1) {
    return { ...base, errors: ['Choose 1 or 2 print positions.'] };
  }
  if (pieces < 1) return { ...base, errors: ['Enter a quantity for at least one size.'] };
  if (pieces > PRINT_PRICING.maxPieces) {
    return { ...base, errors: [`Orders over ${PRINT_PRICING.maxPieces} pieces need a custom quote.`] };
  }
  for (const qty of Object.values(sizes)) {
    if (!Number.isInteger(qty) || (qty ?? 0) < 0) {
      return { ...base, errors: ['Quantities must be whole numbers.'] };
    }
  }

  if (method === 'screen' && pieces < PRINT_PRICING.screenMinimumPieces) {
    return {
      ...base,
      errors: [`Silkscreen printing starts at ${PRINT_PRICING.screenMinimumPieces} pieces.`],
    };
  }

  const tier = tierFor(method, pieces);
  if (!tier) return { ...base, errors: ['That quantity is not on the price list.'] };

  const colorSlots = positions;
  const colors = Array.from({ length: colorSlots }, (_, index) =>
    Math.floor(Number(input.colorsPerPosition?.[index] ?? 0)),
  );
  if (method === 'screen') {
    if (colors.some((count) => !Number.isInteger(count) || count < 1)) {
      return { ...base, errors: ['Enter the number of colors for silkscreen printing.'] };
    }
    if (colors.some((count) => count > PRINT_PRICING.maxColorsPerPosition)) {
      return { ...base, errors: ['That color count needs a custom quote.'] };
    }
  }

  const rushRule = turnaround === 'rush' ? PRINT_PRICING.rush : turnaround === 'same_day' ? PRINT_PRICING.sameDay : null;
  if (rushRule) {
    const allowed = (rushRule.methods as readonly string[]).includes(method);
    if (!allowed || pieces > rushRule.maxPieces) {
      if (input.fastTurnaroundAsCustomQuote && allowed) {
        return {
          ...base,
          needsCustomQuote: true,
          warnings: ['This needs a custom quote. We’ll contact you with pricing.'],
        };
      }
      const name = turnaround === 'rush' ? 'Rush (2–3 business days)' : 'Same-day';
      return {
        ...base,
        errors: [`${name} is only available for DTG and DTF, up to ${rushRule.maxPieces} pieces.`],
      };
    }
  }

  const lines: PriceLine[] = [];
  const supplied = Boolean(input.customerSupplied);
  const baseUnit = supplied ? suppliedUnitCents(tier) : tierGarmentCents(tier, garment);
  for (const size of SIZES) {
    const qty = sizes[size] ?? 0;
    if (qty < 1) continue;
    lines.push(
      line(
        'print',
        supplied
          ? `${METHOD_LABEL[method]} print on your garment, ${size}, 1 position`
          : `${METHOD_LABEL[method]} ${GARMENT_LABEL[garment]}, ${size}, 1 position`,
        qty,
        baseUnit,
      ),
    );
  }

  if (sizeStepApplies(supplied)) {
    const qty2xl = sizes['2XL'] ?? 0;
    if (qty2xl > 0) {
      lines.push(line('size_2xl', '2XL size step', qty2xl, sizeUpchargeCents('2XL')));
    }
    const bigQty = SIZES.filter((size) => isBigSize(size)).reduce((sum, size) => sum + (sizes[size] ?? 0), 0);
    if (bigQty > 0) {
      lines.push(line('big_size', '3XL and larger size step', bigQty, sizeUpchargeCents('3XL')));
    }
  }

  if (positions >= 2) {
    lines.push(line('second_position', 'Second print position', pieces, tier.secondCents));
  }

  const warnings: string[] = [];
  if (method === 'screen') {
    const screenTier = tier as typeof tier & { extraColorCents: number };
    const colorCount = colors.reduce((sum, count) => sum + count, 0);
    const extraColors = colors.reduce((sum, count) => sum + Math.max(0, count - 1), 0);
    if (extraColors > 0) {
      lines.push(
        line(
          'extra_color',
          `Extra ink colors (${extraColors} per piece)`,
          pieces * extraColors,
          screenTier.extraColorCents,
        ),
      );
    }
    if (input.waiveScreenSetup) {
      lines.push(
        line(
          'screen_credit',
          'Repeat-order silkscreen credit',
          colorCount,
          -PRINT_PRICING.screenRepeatCreditCentsPerColor,
        ),
      );
      warnings.push('Repeat-order silkscreen credit applied.');
    }
  }

  const orderBeforeFees = lines.reduce((sum, entry) => sum + entry.totalCents, 0);

  if (input.artFee) {
    lines.push(line('art_fee', 'Artwork design or cleanup', 1, PRINT_PRICING.artFeeCents));
  }

  let depositBps: number = STANDARD_DEPOSIT_BPS;
  if (turnaround === 'rush') {
    lines.push(line('rush', turnaroundFeeLabel('rush'), 1, turnaroundFeeCents('rush', orderBeforeFees)));
    depositBps = PRINT_PRICING.rush.depositBps;
    warnings.push('Rush orders require a 50% deposit now. The balance is due before pickup or delivery.');
  } else if (turnaround === 'same_day') {
    lines.push(line('same_day', turnaroundFeeLabel('same_day'), 1, turnaroundFeeCents('same_day', orderBeforeFees)));
    depositBps = PRINT_PRICING.sameDay.depositBps;
    warnings.push('Same-day orders are paid in full before we start.');
  } else if (STANDARD_DEPOSIT_BPS >= 10000) {
    warnings.push('The full total is due when you accept this quote.');
  } else if (STANDARD_DEPOSIT_BPS > 0) {
    warnings.push('A deposit is due when you accept this quote. The balance is due before pickup or delivery.');
  }

  if (input.customerSupplied) {
    warnings.push('You are supplying the garments, so this price is the print charge only.');
  }
  if (fulfillment === 'ship') {
    warnings.push('Shipping is calculated at fulfillment and is not included.');
  } else {
    warnings.push('Local pickup is free.');
  }

  return finish({ ...base, warnings }, lines, turnaround, depositBps);
}

function flag(value: string | undefined): boolean {
  const raw = (value ?? '').trim().toLowerCase();
  return raw === '1' || raw === 'yes' || raw === 'true' || raw === 'on';
}

export function parseCalculatorFields(fields: CalculatorFields): {
  input?: QuoteInput;
  color?: string;
  error?: string;
} {
  const garment = (fields.garment ?? '').trim().toLowerCase();
  // The public form no longer asks for a print method. Estimates default to DTG.
  const method = (fields.method ?? '').trim().toLowerCase() || 'dtg';
  if (!GARMENTS.has(garment)) return { error: 'Choose a tee, long sleeve, sweater, or hoodie.' };
  if (!METHODS.has(method)) return { error: 'Choose DTF, DTG, or silkscreen.' };

  let parsed: unknown;
  try {
    parsed = JSON.parse(fields.sizesJson || '{}');
  } catch {
    return { error: 'Size quantities could not be read.' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { error: 'Size quantities could not be read.' };
  }

  const positionRaw = (fields.positions ?? '').trim().toLowerCase();
  const placement: Placement =
    fields.placement === 'specialty' || positionRaw === 'specialty' ? 'specialty' : 'standard';
  const positions = placement === 'specialty' ? 1 : Math.floor(Number(positionRaw || '1'));

  const colors = (fields.colorsPerPosition ?? '')
    .split(/[,\s]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => Math.floor(Number(part)))
    .filter((count) => Number.isInteger(count));

  const turnaroundRaw = (fields.turnaround ?? 'standard').trim().toLowerCase();
  const turnaround: Turnaround =
    turnaroundRaw === 'rush' || turnaroundRaw === 'same_day' || turnaroundRaw === 'same-day'
      ? turnaroundRaw === 'same-day'
        ? 'same_day'
        : (turnaroundRaw as Turnaround)
      : 'standard';

  const fulfillment: Fulfillment = (fields.fulfillment ?? '').trim().toLowerCase() === 'pickup' ? 'pickup' : 'ship';
  const color = (fields.color ?? '').trim().slice(0, 40);

  return {
    color,
    input: {
      garment: garment as Garment,
      method: method as Method,
      sizes: parsed as SizeMap,
      positions,
      placement,
      colorsPerPosition: colors,
      artFee: flag(fields.artFee),
      customerSupplied: flag(fields.customerSupplied),
      turnaround,
      fulfillment,
      waiveScreenSetup: false,
    },
  };
}

export function sumLineCode(result: PriceResult, code: string): number {
  return result.lines.filter((entry) => entry.code === code).reduce((sum, entry) => sum + entry.totalCents, 0);
}
