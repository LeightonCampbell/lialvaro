import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  PRINTED_BIG_SIZE_UPCHARGE,
  STANDARD_DEPOSIT_BPS,
  blankUnitCents,
  priceQuote,
  sumLineCode,
  tierFor,
  type Garment,
  type Method,
  type SizeMap,
} from '../src/lib/print-pricing';

function sizes(quantity: number, size: 'M' | '3XL' = 'M'): SizeMap {
  return { [size]: quantity };
}

function quote(
  partial: Partial<Parameters<typeof priceQuote>[0]> & {
    garment?: Garment;
    method?: Method;
    quantity?: number;
  } = {},
) {
  const quantity = partial.quantity ?? 10;
  const { quantity: _ignored, sizes: sizeMap, ...rest } = partial;
  return priceQuote({
    garment: 'tee',
    method: 'dtg',
    sizes: sizeMap ?? sizes(quantity),
    positions: 1,
    placement: 'standard',
    turnaround: 'standard',
    fulfillment: 'ship',
    ...rest,
  });
}

describe('tier boundaries', () => {
  const boundaries: Array<[Method, number, number, number]> = [
    ['dtf', 12, 1900, 500],
    ['dtf', 13, 1700, 500],
    ['dtf', 24, 1700, 500],
    ['dtf', 25, 1500, 400],
    ['dtf', 49, 1500, 400],
    ['dtf', 50, 1200, 300],
    ['dtf', 99, 1200, 300],
    ['dtf', 100, 1000, 300],
    ['dtg', 12, 2200, 800],
    ['dtg', 13, 1900, 800],
    ['dtg', 24, 1900, 800],
    ['dtg', 25, 1700, 700],
    ['dtg', 49, 1700, 700],
    ['dtg', 50, 1500, 600],
    ['dtg', 99, 1500, 600],
    ['dtg', 100, 1200, 500],
  ];

  it.each(boundaries)('%s qty %i uses first %i and second %i', (method, quantity, first, second) => {
    const tier = tierFor(method, quantity);
    expect(tier?.firstCents).toBe(first);
    expect(tier?.secondCents).toBe(second);
    const one = quote({ method, quantity, positions: 1 });
    const two = quote({ method, quantity, positions: 2 });
    expect(one.ok).toBe(true);
    expect(sumLineCode(one, 'print')).toBe(quantity * first);
    expect(sumLineCode(one, 'second_position')).toBe(0);
    expect(sumLineCode(two, 'second_position')).toBe(quantity * second);
    expect(two.totalCents - one.totalCents).toBe(quantity * second);
  });

  it('rejects screen printing below 24 and prices the screen breaks', () => {
    const rejected = quote({ method: 'screen', quantity: 23, colorsPerPosition: [1] });
    expect(rejected.ok).toBe(false);
    expect(rejected.payable).toBe(false);
    expect(rejected.errors.join(' ')).toMatch(/24/);
    expect(rejected.totalCents).toBe(0);

    const screenBreaks: Array<[number, number, number]> = [
      [24, 1500, 500],
      [49, 1500, 500],
      [50, 1000, 400],
      [99, 1000, 400],
      [100, 800, 200],
    ];
    for (const [quantity, first, second] of screenBreaks) {
      const priced = quote({ method: 'screen', quantity, positions: 2, colorsPerPosition: [2, 1] });
      expect(priced.ok, `qty ${quantity}`).toBe(true);
      expect(sumLineCode(priced, 'print')).toBe(quantity * first);
      expect(sumLineCode(priced, 'second_position')).toBe(quantity * second);
      expect(sumLineCode(priced, 'screen_setup')).toBe(3 * 2000);
    }
  });
});

describe('garment, size, and supplied blanks', () => {
  it('adds sweater and hoodie amounts and a separate 3XL line', () => {
    expect(PRINTED_BIG_SIZE_UPCHARGE).toBe(true);
    const hoodie = quote({
      method: 'dtf',
      garment: 'hoodie',
      quantity: 30,
      positions: 2,
      sizes: { M: 29, '3XL': 1 },
    });
    expect(hoodie.ok).toBe(true);
    expect(sumLineCode(hoodie, 'print')).toBe(30 * 1500);
    expect(sumLineCode(hoodie, 'second_position')).toBe(30 * 400);
    expect(sumLineCode(hoodie, 'garment_addon')).toBe(30 * 1200);
    expect(sumLineCode(hoodie, 'big_size')).toBe(200);
    expect(hoodie.totalCents).toBe(93200);

    const sweater = quote({ garment: 'sweater', method: 'dtg', quantity: 1 });
    const tee = quote({ garment: 'tee', method: 'dtg', quantity: 1 });
    expect(sweater.totalCents - tee.totalCents).toBe(1000);
    expect(sumLineCode(sweater, 'garment_addon')).toBe(1000);
    expect(sumLineCode(tee, 'garment_addon')).toBe(0);
  });

  it('prices blanks at $5 / $10 / $12 with $2 from 3XL up', () => {
    expect(blankUnitCents('tee', 'M')).toBe(500);
    expect(blankUnitCents('sweater', '2XL')).toBe(1000);
    expect(blankUnitCents('hoodie', 'XL')).toBe(1200);
    expect(blankUnitCents('tee', '3XL')).toBe(700);
    expect(blankUnitCents('tee', '5XL')).toBe(700);
    expect(blankUnitCents('sweater', '4XL')).toBe(1200);
    expect(blankUnitCents('hoodie', '3XL')).toBe(1400);
    expect(blankUnitCents('hoodie', '2XL')).toBe(1200);
  });

  it('subtracts $5 per piece for customer-supplied garments and drops the garment add-on', () => {
    const supplied = quote({
      method: 'dtf',
      garment: 'hoodie',
      quantity: 12,
      customerSupplied: true,
      positions: 1,
    });
    expect(supplied.ok).toBe(true);
    expect(sumLineCode(supplied, 'print')).toBe(12 * 1900);
    expect(sumLineCode(supplied, 'garment_addon')).toBe(0);
    expect(sumLineCode(supplied, 'customer_supplied')).toBe(12 * -500);
    expect(supplied.totalCents).toBe(16800);

    const big = quote({
      method: 'dtf',
      quantity: 1,
      customerSupplied: true,
      sizes: { '5XL': 1 },
    });
    expect(sumLineCode(big, 'big_size')).toBe(200);
    expect(big.totalCents).toBe(1900 - 500 + 200);
  });
});

describe('fees, setup, deposits, and specialty', () => {
  it('charges screen setup per color per position and can waive it', () => {
    const setup = quote({
      method: 'screen',
      quantity: 50,
      positions: 1,
      colorsPerPosition: [3],
    });
    expect(setup.totalCents).toBe(50 * 1000 + 3 * 2000);
    expect(sumLineCode(setup, 'screen_setup')).toBe(6000);

    const waived = quote({
      method: 'screen',
      quantity: 50,
      positions: 1,
      colorsPerPosition: [3],
      waiveScreenSetup: true,
    });
    expect(sumLineCode(waived, 'screen_setup')).toBe(0);
    expect(waived.totalCents).toBe(50 * 1000);
    expect(waived.warnings.join(' ')).toMatch(/waived/i);
  });

  it('adds the art fee once per order', () => {
    const priced = quote({ quantity: 10, artFee: true });
    expect(sumLineCode(priced, 'art_fee')).toBe(7500);
    expect(priced.totalCents).toBe(10 * 2200 + 7500);
  });

  it('gates rush and same-day and sets their deposits', () => {
    expect(STANDARD_DEPOSIT_BPS).toBe(10000);

    const standard = quote({ quantity: 10, fulfillment: 'pickup' });
    expect(standard.depositCents).toBe(standard.totalCents);
    expect(standard.balanceCents).toBe(0);
    expect(standard.shippingLabel).toBe('Pickup (free)');
    expect(standard.turnaroundLabel).toMatch(/5/);

    const rush = quote({ quantity: 20, method: 'dtg', turnaround: 'rush' });
    expect(rush.ok).toBe(true);
    expect(sumLineCode(rush, 'rush')).toBe(10000);
    expect(rush.totalCents).toBe(20 * 1900 + 10000);
    expect(rush.depositCents).toBe(24000);
    expect(rush.balanceCents).toBe(24000);

    const sameDay = quote({ quantity: 12, method: 'dtf', turnaround: 'same_day' });
    expect(sameDay.ok).toBe(true);
    expect(sumLineCode(sameDay, 'same_day')).toBe(5000);
    expect(sameDay.depositCents).toBe(sameDay.totalCents);

    expect(quote({ method: 'screen', quantity: 24, colorsPerPosition: [1], turnaround: 'rush' }).ok).toBe(false);
    expect(quote({ quantity: 25, turnaround: 'rush' }).ok).toBe(false);
    expect(quote({ quantity: 25, method: 'dtf', turnaround: 'same_day' }).ok).toBe(false);
    expect(quote({ method: 'screen', quantity: 24, colorsPerPosition: [1], turnaround: 'same_day' }).errors.join(' ')).toMatch(
      /DTG and DTF/,
    );
  });

  it('routes specialty placement, a third location, and unknown sizes to a custom quote', () => {
    const specialty = quote({ placement: 'specialty', quantity: 8 });
    expect(specialty.needsCustomQuote).toBe(true);
    expect(specialty.ok).toBe(false);
    expect(specialty.payable).toBe(false);
    expect(specialty.totalCents).toBe(0);
    expect(specialty.lines).toHaveLength(0);
    expect(specialty.warnings.join(' ')).toMatch(/custom quote/i);

    const third = quote({ positions: 3, quantity: 8 });
    expect(third.needsCustomQuote).toBe(true);

    const oversized = priceQuote({
      garment: 'tee',
      method: 'dtg',
      sizes: { '6XL': 4 } as SizeMap,
      positions: 1,
    });
    expect(oversized.needsCustomQuote).toBe(true);
    expect(oversized.totalCents).toBe(0);
  });
});

describe('sample quotes', () => {
  it('prices the five owner samples', () => {
    const a = quote({ method: 'dtg', quantity: 10, positions: 1, turnaround: 'standard', fulfillment: 'pickup' });
    expect(a.lines.map((entry) => [entry.code, entry.totalCents])).toEqual([['print', 22000]]);
    expect(a.totalCents).toBe(22000);
    expect(a.depositCents).toBe(22000);
    expect(a.shippingLabel).toBe('Pickup (free)');

    const b = quote({
      method: 'dtf',
      garment: 'hoodie',
      positions: 2,
      sizes: { M: 29, '3XL': 1 },
      turnaround: 'standard',
    });
    expect(b.totalCents).toBe(93200);
    expect(b.depositCents).toBe(93200);
    expect(b.shippingLabel).toMatch(/fulfillment/);

    const c = quote({ method: 'screen', quantity: 50, positions: 1, colorsPerPosition: [3] });
    expect(c.totalCents).toBe(56000);
    expect(sumLineCode(c, 'screen_setup')).toBe(6000);

    const d = quote({ method: 'dtg', quantity: 20, turnaround: 'rush' });
    expect(d.totalCents).toBe(48000);
    expect(d.depositCents).toBe(24000);
    expect(d.balanceCents).toBe(24000);

    const e = quote({ method: 'dtf', quantity: 12, positions: 1, customerSupplied: true });
    expect(e.totalCents).toBe(16800);
    expect(e.depositCents).toBe(16800);
  });
});

describe('catalog blanks', () => {
  it('matches the seed prices for blank tee, sweater, and hoodie', () => {
    const seed = JSON.parse(readFileSync(new URL('../src/data/catalog.seed.json', import.meta.url), 'utf8')) as {
      products: Array<{
        category: string;
        garment?: Garment;
        variants: Array<{ size: string; retailPriceCents: number }>;
      }>;
    };
    const blanks = seed.products.filter((product) => product.category === 'blanks');
    expect(blanks.map((product) => product.garment).sort()).toEqual(['hoodie', 'sweater', 'tee']);
    for (const product of blanks) {
      expect(product.garment).toBeTruthy();
      for (const variant of product.variants) {
        expect(variant.retailPriceCents).toBe(blankUnitCents(product.garment!, variant.size));
      }
    }
  });
});
