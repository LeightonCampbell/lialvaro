/**
 * Owner price list, integer cents.
 *
 * Printed tier prices include a standard tee. Sweaters and hoodies add a flat
 * garment amount on top. A second print position is an extra per piece.
 *
 * Assumptions (also called out in the pull request):
 * - PRINTED_BIG_SIZE_UPCHARGE: 3XL and larger add the same $2 used on blanks
 *   to printed pieces, including customer-supplied garments.
 * - STANDARD_DEPOSIT_BPS: 10000 means the full total is due when a standard
 *   order is accepted. The owner set deposits only for rush (50%) and same-day
 *   (100%). Change this one value to require a smaller standard deposit.
 * - DESIGN_STUDIO_METHOD: Design Studio tees and hoodies are priced as DTG.
 *   Caps are not on this list and stay on catalog prices.
 */
export const PRINT_PRICING = {
  currency: 'usd',
  /** ASSUMPTION: printed 3XL+ uses the blank upcharge. */
  printedBigSizeUpcharge: true,
  /** ASSUMPTION: standard custom work is paid in full at acceptance (10000 = 100%). */
  standardDepositBps: 10000,
  /** Design Studio tees and hoodies use this method. Caps stay on catalog prices. */
  designStudioMethod: 'dtg' as const,
  blankCents: {
    tee: 500,
    sweater: 1000,
    hoodie: 1200,
  },
  /** Added to the included-tee print price. Tees add nothing. */
  printedGarmentAddCents: {
    tee: 0,
    sweater: 1000,
    hoodie: 1200,
  },
  bigSizeUpchargeCents: 200,
  customerSuppliedDiscountCents: 500,
  artFeeCents: 7500,
  screenSetupCentsPerColor: 2000,
  screenMinimumPieces: 24,
  /** Abuse guard, not a color limit. The price list has no color cap. */
  maxColorsPerPosition: 99,
  maxPieces: 5000,
  standardTurnaround: '5–7 business days',
  rush: {
    feeCents: 10000,
    maxPieces: 24,
    methods: ['dtf', 'dtg'] as const,
    depositBps: 5000,
    label: '2–3 business days',
  },
  sameDay: {
    feeCents: 5000,
    maxPieces: 24,
    methods: ['dtf', 'dtg'] as const,
    depositBps: 10000,
    label: 'Same day',
  },
  tiers: {
    dtf: [
      { min: 1, max: 12, firstCents: 1900, secondCents: 500 },
      { min: 13, max: 24, firstCents: 1700, secondCents: 500 },
      { min: 25, max: 49, firstCents: 1500, secondCents: 400 },
      { min: 50, max: 99, firstCents: 1200, secondCents: 300 },
      { min: 100, max: null, firstCents: 1000, secondCents: 300 },
    ],
    dtg: [
      { min: 1, max: 12, firstCents: 2200, secondCents: 800 },
      { min: 13, max: 24, firstCents: 1900, secondCents: 800 },
      { min: 25, max: 49, firstCents: 1700, secondCents: 700 },
      { min: 50, max: 99, firstCents: 1500, secondCents: 600 },
      { min: 100, max: null, firstCents: 1200, secondCents: 500 },
    ],
    screen: [
      { min: 24, max: 49, firstCents: 1500, secondCents: 500 },
      { min: 50, max: 99, firstCents: 1000, secondCents: 400 },
      { min: 100, max: null, firstCents: 800, secondCents: 200 },
    ],
  },
} as const;

export type PrintMethod = keyof typeof PRINT_PRICING.tiers;
export type BlankGarment = keyof typeof PRINT_PRICING.blankCents;
