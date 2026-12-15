/**
 * Owner price list, integer cents. Approved Dec 15, 2026 (pricing review items 1-9).
 *
 * How it works:
 * - Every printed price is ALL-IN per piece for that garment with one print
 *   position, sizes S-XL. There is no "tee price plus blank price" math.
 * - DTF and DTG share the same quantity breaks: 1-11, 12-23, 24-47, 48-99, 100+.
 *   Screen print starts at 24 pieces: 24-47, 48-99, 100+.
 * - Screen print prices include the screens (no separate setup line) and one ink
 *   color per position. Each extra ink color adds a per-piece amount.
 * - A second print position is a per-piece add, by tier.
 * - Customer-supplied garments pay the tee print price for that method and tier
 *   minus customerSuppliedDiscountCents, for any garment type.
 * - Size steps: 2XL adds 2XL step, 3XL-5XL adds the larger step. They are blank
 *   cost pass-throughs, so they apply to garments we supply, on blanks and on
 *   printed pieces.
 * - Rush and same-day are a percentage of the order (excluding the art fee) with
 *   a minimum, DTG/DTF only, up to 24 pieces.
 *
 * Judgment calls are listed in the pull request. Change numbers here only.
 */
export const PRINT_PRICING = {
  currency: 'usd',
  /** Size steps (cents) over the S-XL price, on blanks and on printed pieces we supply. */
  sizeUpchargeCents: { '2XL': 200, '3XL': 400, '4XL': 400, '5XL': 400 } as Record<string, number>,
  /**
   * The size steps pass the blank cost through. When the customer supplies the
   * garment there is no blank to pass through, so this stays false.
   */
  sizeUpchargeOnCustomerSupplied: false,
  /** ASSUMPTION: standard custom work is paid in full at acceptance (10000 = 100%). */
  standardDepositBps: 10000,
  /** Design Studio tees and hoodies use this method. Caps stay on catalog prices. */
  designStudioMethod: 'dtg' as const,
  /** Unprinted blanks, S-XL. 2XL and larger add sizeUpchargeCents. */
  blankCents: {
    tee: 800,
    longsleeve: 1100,
    sweater: 1500,
    hoodie: 2000,
  },
  /** Customer-supplied garments: tee print price for the method and tier minus this. */
  customerSuppliedDiscountCents: 600,
  artFeeCents: 7500,
  /**
   * Repeat-order credit the owner can apply in admin to a screen-print quote,
   * per ink color per position. Screens are now included in the price.
   */
  screenRepeatCreditCentsPerColor: 2000,
  screenMinimumPieces: 24,
  /** Abuse guard, not a color limit. The price list has no color cap. */
  maxColorsPerPosition: 99,
  maxPieces: 5000,
  standardTurnaround: '5–7 business days',
  /** 2-3 business days: +25% of the order, minimum $50, 50% down. */
  rush: {
    percentBps: 2500,
    minCents: 5000,
    maxPieces: 24,
    methods: ['dtf', 'dtg'] as const,
    depositBps: 5000,
    label: '2–3 business days',
  },
  /** Same day: +50% of the order, minimum $75, paid in full up front. */
  sameDay: {
    percentBps: 5000,
    minCents: 7500,
    maxPieces: 24,
    methods: ['dtf', 'dtg'] as const,
    depositBps: 10000,
    label: 'Same day',
  },
  tiers: {
    dtf: [
      { min: 1, max: 11, unitCents: { tee: 2000, longsleeve: 2300, sweater: 2700, hoodie: 3000 }, secondCents: 700 },
      { min: 12, max: 23, unitCents: { tee: 1800, longsleeve: 2100, sweater: 2500, hoodie: 2800 }, secondCents: 600 },
      { min: 24, max: 47, unitCents: { tee: 1600, longsleeve: 1900, sweater: 2300, hoodie: 2600 }, secondCents: 600 },
      { min: 48, max: 99, unitCents: { tee: 1300, longsleeve: 1600, sweater: 2000, hoodie: 2300 }, secondCents: 500 },
      { min: 100, max: null, unitCents: { tee: 1100, longsleeve: 1400, sweater: 1800, hoodie: 2100 }, secondCents: 500 },
    ],
    dtg: [
      { min: 1, max: 11, unitCents: { tee: 2300, longsleeve: 2600, sweater: 3000, hoodie: 3300 }, secondCents: 1000 },
      { min: 12, max: 23, unitCents: { tee: 2000, longsleeve: 2300, sweater: 2700, hoodie: 3000 }, secondCents: 900 },
      { min: 24, max: 47, unitCents: { tee: 1800, longsleeve: 2100, sweater: 2500, hoodie: 2800 }, secondCents: 800 },
      { min: 48, max: 99, unitCents: { tee: 1600, longsleeve: 1900, sweater: 2300, hoodie: 2600 }, secondCents: 700 },
      { min: 100, max: null, unitCents: { tee: 1400, longsleeve: 1700, sweater: 2100, hoodie: 2400 }, secondCents: 600 },
    ],
    /** Screens included, one ink color per position. extraColorCents is per piece per extra color. */
    screen: [
      { min: 24, max: 47, unitCents: { tee: 1600, longsleeve: 1900, sweater: 2300, hoodie: 2600 }, secondCents: 400, extraColorCents: 150 },
      { min: 48, max: 99, unitCents: { tee: 1250, longsleeve: 1550, sweater: 1950, hoodie: 2250 }, secondCents: 350, extraColorCents: 100 },
      { min: 100, max: null, unitCents: { tee: 1000, longsleeve: 1300, sweater: 1700, hoodie: 2000 }, secondCents: 300, extraColorCents: 75 },
    ],
  },
} as const;

export type PrintMethod = keyof typeof PRINT_PRICING.tiers;
export type BlankGarment = keyof typeof PRINT_PRICING.blankCents;
