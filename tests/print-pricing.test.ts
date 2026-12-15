import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import sameDayConfig from '../src/data/same-day.json';
import { PRINT_PRICING } from '../src/data/print-pricing';
import { listProducts } from '../src/lib/catalog';
import {
  SIZE_UPCHARGE_ON_CUSTOMER_SUPPLIED,
  STANDARD_DEPOSIT_BPS,
  blankUnitCents,
  parseCalculatorFields,
  priceQuote,
  printedUnitCents,
  sizeUpchargeCents,
  sumLineCode,
  tierFor,
  turnaroundFeeCents,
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
  // [method, quantity, tee, long sleeve, sweater, hoodie, second position] in cents
  const boundaries: Array<[Method, number, number, number, number, number, number]> = [
    ['dtf', 1, 2000, 2300, 2700, 3000, 700],
    ['dtf', 11, 2000, 2300, 2700, 3000, 700],
    ['dtf', 12, 1800, 2100, 2500, 2800, 600],
    ['dtf', 23, 1800, 2100, 2500, 2800, 600],
    ['dtf', 24, 1600, 1900, 2300, 2600, 600],
    ['dtf', 47, 1600, 1900, 2300, 2600, 600],
    ['dtf', 48, 1300, 1600, 2000, 2300, 500],
    ['dtf', 99, 1300, 1600, 2000, 2300, 500],
    ['dtf', 100, 1100, 1400, 1800, 2100, 500],
    ['dtf', 1000, 1100, 1400, 1800, 2100, 500],
    ['dtg', 1, 2300, 2600, 3000, 3300, 1000],
    ['dtg', 11, 2300, 2600, 3000, 3300, 1000],
    ['dtg', 12, 2000, 2300, 2700, 3000, 900],
    ['dtg', 23, 2000, 2300, 2700, 3000, 900],
    ['dtg', 24, 1800, 2100, 2500, 2800, 800],
    ['dtg', 47, 1800, 2100, 2500, 2800, 800],
    ['dtg', 48, 1600, 1900, 2300, 2600, 700],
    ['dtg', 99, 1600, 1900, 2300, 2600, 700],
    ['dtg', 100, 1400, 1700, 2100, 2400, 600],
    ['dtg', 1000, 1400, 1700, 2100, 2400, 600],
  ];

  it.each(boundaries)('%s qty %i is all-in per garment', (method, quantity, tee, longsleeve, sweater, hoodie, second) => {
    const tier = tierFor(method, quantity);
    expect(tier?.secondCents).toBe(second);
    const expected: Record<Garment, number> = { tee, longsleeve, sweater, hoodie };
    for (const garment of Object.keys(expected) as Garment[]) {
      const one = quote({ method, garment, quantity, positions: 1 });
      const two = quote({ method, garment, quantity, positions: 2 });
      expect(one.ok, garment).toBe(true);
      expect(sumLineCode(one, 'print')).toBe(quantity * expected[garment]);
      expect(one.totalCents).toBe(quantity * expected[garment]);
      expect(sumLineCode(one, 'second_position')).toBe(0);
      expect(sumLineCode(two, 'second_position')).toBe(quantity * second);
      expect(two.totalCents - one.totalCents).toBe(quantity * second);
      expect(printedUnitCents({ garment, method, totalPieces: quantity, size: 'M', positions: 1 })).toBe(expected[garment]);
    }
  });

  it('uses the old tier edges nowhere (12 vs 13, 24 vs 25, 49 vs 50 changed)', () => {
    expect(tierFor('dtg', 12)?.unitCents.tee).toBe(2000);
    expect(tierFor('dtg', 13)?.unitCents.tee).toBe(2000);
    expect(tierFor('dtg', 24)?.unitCents.tee).toBe(1800);
    expect(tierFor('dtg', 25)?.unitCents.tee).toBe(1800);
    expect(tierFor('dtg', 48)?.unitCents.tee).toBe(1600);
    expect(tierFor('dtg', 49)?.unitCents.tee).toBe(1600);
    expect(tierFor('dtf', 11)?.min).toBe(1);
    expect(tierFor('dtf', 12)?.min).toBe(12);
  });

  it('rejects screen printing below 24 and prices the screen breaks with screens included', () => {
    const rejected = quote({ method: 'screen', quantity: 23, colorsPerPosition: [1] });
    expect(rejected.ok).toBe(false);
    expect(rejected.payable).toBe(false);
    expect(rejected.errors.join(' ')).toMatch(/24/);
    expect(rejected.totalCents).toBe(0);

    // [quantity, tee, long sleeve, sweater, hoodie, second position, extra color]
    const screenBreaks: Array<[number, number, number, number, number, number, number]> = [
      [24, 1600, 1900, 2300, 2600, 400, 150],
      [47, 1600, 1900, 2300, 2600, 400, 150],
      [48, 1250, 1550, 1950, 2250, 350, 100],
      [99, 1250, 1550, 1950, 2250, 350, 100],
      [100, 1000, 1300, 1700, 2000, 300, 75],
      [500, 1000, 1300, 1700, 2000, 300, 75],
    ];
    for (const [quantity, tee, ls, sweater, hoodie, second, extra] of screenBreaks) {
      const expected: Record<Garment, number> = { tee, longsleeve: ls, sweater, hoodie };
      for (const garment of Object.keys(expected) as Garment[]) {
        const one = quote({ method: 'screen', garment, quantity, positions: 1, colorsPerPosition: [1] });
        expect(one.ok, `${garment} ${quantity}`).toBe(true);
        expect(one.totalCents).toBe(quantity * expected[garment]);
        expect(sumLineCode(one, 'screen_setup')).toBe(0);
      }
      const priced = quote({ method: 'screen', quantity, positions: 2, colorsPerPosition: [2, 1] });
      expect(sumLineCode(priced, 'print')).toBe(quantity * tee);
      expect(sumLineCode(priced, 'second_position')).toBe(quantity * second);
      expect(sumLineCode(priced, 'extra_color')).toBe(quantity * extra);
      expect(priced.totalCents).toBe(quantity * (tee + second + extra));
    }
  });

  it('charges each extra ink color per piece, on every position', () => {
    const priced = quote({ method: 'screen', garment: 'hoodie', quantity: 100, positions: 2, colorsPerPosition: [2, 3] });
    expect(sumLineCode(priced, 'print')).toBe(100 * 2000);
    expect(sumLineCode(priced, 'second_position')).toBe(100 * 300);
    expect(sumLineCode(priced, 'extra_color')).toBe(100 * 3 * 75);
    expect(priced.totalCents).toBe(100 * 2300 + 22500);
  });
});

describe('blanks and size steps', () => {
  it('prices blanks at $8 / $11 / $15 / $20 with 2XL +$2 and 3XL-5XL +$4', () => {
    const expected: Record<Garment, [number, number, number]> = {
      tee: [800, 1000, 1200],
      longsleeve: [1100, 1300, 1500],
      sweater: [1500, 1700, 1900],
      hoodie: [2000, 2200, 2400],
    };
    for (const garment of Object.keys(expected) as Garment[]) {
      const [base, xxl, big] = expected[garment];
      for (const size of ['S', 'M', 'L', 'XL']) expect(blankUnitCents(garment, size)).toBe(base);
      expect(blankUnitCents(garment, '2XL')).toBe(xxl);
      for (const size of ['3XL', '4XL', '5XL']) expect(blankUnitCents(garment, size)).toBe(big);
    }
    expect(sizeUpchargeCents('XL')).toBe(0);
    expect(sizeUpchargeCents('2XL')).toBe(200);
    expect(sizeUpchargeCents('3XL')).toBe(400);
    expect(sizeUpchargeCents('5XL')).toBe(400);
  });

  it('adds the size step as its own line on printed pieces', () => {
    const priced = quote({ quantity: 12, sizes: { M: 8, '2XL': 2, '3XL': 1, '5XL': 1 } });
    expect(sumLineCode(priced, 'print')).toBe(12 * 2000);
    expect(sumLineCode(priced, 'size_2xl')).toBe(2 * 200);
    expect(sumLineCode(priced, 'big_size')).toBe(2 * 400);
    expect(priced.totalCents).toBe(12 * 2000 + 400 + 800);
  });
});

describe('customer-supplied garments', () => {
  it('uses the tee print price minus $6 for any garment and skips size steps', () => {
    expect(SIZE_UPCHARGE_ON_CUSTOMER_SUPPLIED).toBe(false);
    const supplied = quote({
      method: 'dtf',
      garment: 'hoodie',
      quantity: 12,
      customerSupplied: true,
      positions: 1,
    });
    expect(supplied.ok).toBe(true);
    expect(sumLineCode(supplied, 'print')).toBe(12 * (1800 - 600));
    expect(supplied.totalCents).toBe(14400);
    expect(supplied.lines.map((entry) => entry.code)).toEqual(['print']);

    const tee = quote({ method: 'dtf', garment: 'tee', quantity: 12, customerSupplied: true });
    expect(tee.totalCents).toBe(supplied.totalCents);

    const big = quote({ method: 'dtf', quantity: 1, customerSupplied: true, sizes: { '5XL': 1 } });
    expect(sumLineCode(big, 'big_size')).toBe(0);
    expect(big.totalCents).toBe(2000 - 600);

    const screen = quote({
      method: 'screen',
      quantity: 100,
      customerSupplied: true,
      colorsPerPosition: [1],
    });
    expect(screen.totalCents).toBe(100 * (1000 - 600));

    const second = quote({ method: 'dtg', quantity: 1, positions: 2, customerSupplied: true });
    expect(second.totalCents).toBe(2300 - 600 + 1000);
  });
});

describe('fees, credit, deposits, and specialty', () => {
  it('includes screens in the price and can apply the repeat-order credit', () => {
    const base = quote({ method: 'screen', quantity: 50, positions: 1, colorsPerPosition: [3] });
    expect(base.totalCents).toBe(50 * (1250 + 2 * 100));
    expect(base.lines.some((entry) => entry.code === 'screen_setup')).toBe(false);

    const credited = quote({
      method: 'screen',
      quantity: 50,
      positions: 1,
      colorsPerPosition: [3],
      waiveScreenSetup: true,
    });
    expect(sumLineCode(credited, 'screen_credit')).toBe(-3 * 2000);
    expect(credited.totalCents).toBe(base.totalCents - 6000);
    expect(credited.warnings.join(' ')).toMatch(/credit/i);
  });

  it('adds the art fee once per order', () => {
    const priced = quote({ quantity: 10, artFee: true });
    expect(sumLineCode(priced, 'art_fee')).toBe(7500);
    expect(priced.totalCents).toBe(10 * 2300 + 7500);
  });

  it('prices rush at 25% (min $50) and same-day at 50% (min $75), art fee excluded', () => {
    expect(STANDARD_DEPOSIT_BPS).toBe(10000);

    const standard = quote({ quantity: 10, fulfillment: 'pickup' });
    expect(standard.depositCents).toBe(standard.totalCents);
    expect(standard.balanceCents).toBe(0);
    expect(standard.shippingLabel).toBe('Pickup (free)');
    expect(standard.turnaroundLabel).toMatch(/5/);

    const rush = quote({ quantity: 20, method: 'dtg', turnaround: 'rush' });
    expect(rush.ok).toBe(true);
    expect(sumLineCode(rush, 'rush')).toBe(10000);
    expect(rush.totalCents).toBe(20 * 2000 + 10000);
    expect(rush.depositCents).toBe(25000);
    expect(rush.balanceCents).toBe(25000);
    expect(rush.subtotalCents).toBe(20 * 2000);

    const sameDay = quote({ quantity: 12, method: 'dtf', turnaround: 'same_day' });
    expect(sameDay.ok).toBe(true);
    expect(sumLineCode(sameDay, 'same_day')).toBe(10800);
    expect(sameDay.totalCents).toBe(12 * 1800 + 10800);
    expect(sameDay.depositCents).toBe(sameDay.totalCents);

    // Minimums
    const smallRush = quote({ quantity: 1, turnaround: 'rush' });
    expect(sumLineCode(smallRush, 'rush')).toBe(5000);
    const smallSameDay = quote({ quantity: 2, method: 'dtf', turnaround: 'same_day' });
    expect(sumLineCode(smallSameDay, 'same_day')).toBe(7500);

    // Rush is a percentage of the order, not of the art fee.
    const withArt = quote({ quantity: 10, turnaround: 'rush', artFee: true });
    expect(sumLineCode(withArt, 'rush')).toBe(5750);
    expect(withArt.totalCents).toBe(23000 + 7500 + 5750);

    // Same-day always costs more than rush for the same order.
    for (const cents of [0, 1000, 5000, 20000, 55000]) {
      expect(turnaroundFeeCents('same_day', cents)).toBeGreaterThan(turnaroundFeeCents('rush', cents));
    }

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

  it('accepts the long sleeve garment from form fields', () => {
    const parsed = parseCalculatorFields({
      garment: 'longsleeve',
      method: 'dtg',
      sizesJson: '{"M":3}',
      positions: '1',
    });
    expect(parsed.error).toBeUndefined();
    expect(parsed.input?.garment).toBe('longsleeve');
    expect(parseCalculatorFields({ garment: 'cape', method: 'dtg', sizesJson: '{}' }).error).toMatch(/long sleeve/);
  });
});

describe('same-day shop eligibility', () => {
  it('uses the same 24-piece limit as the quote price list', () => {
    expect(sameDayConfig.max_pieces).toBe(PRINT_PRICING.sameDay.maxPieces);
    expect(PRINT_PRICING.sameDay.maxPieces).toBe(24);
  });
});

describe('sample quotes', () => {
  it('prices the three owner samples under the approved prices', () => {
    const a = quote({ method: 'dtg', quantity: 10, positions: 1, turnaround: 'standard', fulfillment: 'pickup' });
    expect(a.lines.map((entry) => [entry.code, entry.totalCents])).toEqual([['print', 23000]]);
    expect(a.totalCents).toBe(23000);
    expect(a.depositCents).toBe(23000);
    expect(a.shippingLabel).toBe('Pickup (free)');

    const b = quote({
      method: 'dtf',
      garment: 'hoodie',
      positions: 2,
      sizes: { M: 30 },
      turnaround: 'standard',
    });
    expect(b.totalCents).toBe(96000);
    expect(b.depositCents).toBe(96000);
    expect(b.shippingLabel).toMatch(/fulfillment/);

    const bMixed = quote({ method: 'dtf', garment: 'hoodie', positions: 2, sizes: { M: 29, '3XL': 1 } });
    expect(bMixed.totalCents).toBe(96000 + 400);

    const c = quote({ method: 'screen', quantity: 50, positions: 1, colorsPerPosition: [3] });
    expect(c.totalCents).toBe(72500);

    const d = quote({ method: 'dtg', quantity: 20, turnaround: 'rush' });
    expect(d.totalCents).toBe(50000);
    expect(d.depositCents).toBe(25000);
    expect(d.balanceCents).toBe(25000);

    const e = quote({ method: 'dtf', quantity: 12, positions: 1, customerSupplied: true });
    expect(e.totalCents).toBe(12 * 1200);
    expect(e.depositCents).toBe(e.totalCents);
  });
});

describe('catalog blanks', () => {
  const blanks = () => listProducts('blanks');
  const byGarment = (garment: string) => blanks().find((product) => product.garment === garment)!;

  it('lists four blank products priced from the price list', () => {
    expect(blanks().map((product) => product.garment).sort()).toEqual(['hoodie', 'longsleeve', 'sweater', 'tee']);
    const ids = new Set<string>();
    const skus = new Set<string>();
    for (const product of blanks()) {
      const sizes = new Set(product.variants.map((variant) => variant.size));
      const colors = new Set(product.variants.map((variant) => variant.color));
      expect(product.variants).toHaveLength(sizes.size * colors.size);
      for (const variant of product.variants) {
        expect(variant.retailPriceCents).toBe(blankUnitCents(product.garment!, variant.size!));
        expect(variant.id).toMatch(/^var_[a-z0-9_]+$/);
        expect(ids.has(variant.id)).toBe(false);
        expect(skus.has(variant.sku!)).toBe(false);
        ids.add(variant.id);
        skus.add(variant.sku!);
      }
    }
    expect(byGarment('tee').variants[0].retailPriceCents).toBe(800);
  });

  it('sells the Gildan 18000 crewneck in S to 5XL with the owner photo', () => {
    const crew = byGarment('sweater');
    expect(crew.name).toBe('Gildan 18000 Heavy Blend Crewneck Sweatshirt');
    expect(crew.brand).toBe('Gildan');
    expect(crew.style).toBe('18000');
    expect(crew.slug).toBe('blank-sweater');
    expect([...new Set(crew.variants.map((variant) => variant.size))]).toEqual(['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL']);
    expect(crew.variants[0].color).toBe('Black');
    expect(crew.photoColor).toBe('Black');
    expect(crew.imageUrl).toBe('/images/products/gildan-18000-black-front.jpg');
    expect(crew.variants.find((variant) => variant.size === 'M')?.retailPriceCents).toBe(1500);
    expect(crew.variants.find((variant) => variant.size === '2XL')?.retailPriceCents).toBe(1700);
    expect(crew.variants.find((variant) => variant.size === '3XL')?.retailPriceCents).toBe(1900);
  });

  it('sells the Gildan 5400 long sleeve in S to 3XL only', () => {
    const ls = byGarment('longsleeve');
    expect(ls.name).toBe('Gildan 5400 Heavy Cotton Long Sleeve T-Shirt');
    expect(ls.style).toBe('5400');
    expect([...new Set(ls.variants.map((variant) => variant.size))]).toEqual(['S', 'M', 'L', 'XL', '2XL', '3XL']);
    expect(ls.variants.some((variant) => variant.size === '4XL' || variant.size === '5XL')).toBe(false);
    expect(ls.variants[0].color).toBe('Black');
    expect(ls.imageUrl).toBe('/images/products/gildan-5400-black-front.jpg');
    expect(ls.variants.find((variant) => variant.size === 'L')?.retailPriceCents).toBe(1100);
    expect(ls.variants.find((variant) => variant.size === '2XL')?.retailPriceCents).toBe(1300);
    expect(ls.variants.find((variant) => variant.size === '3XL')?.retailPriceCents).toBe(1500);
  });

  it('ships the product photos', () => {
    for (const garment of ['sweater', 'longsleeve']) {
      const image = byGarment(garment).imageUrl!;
      expect(existsSync(new URL('../public' + image, import.meta.url))).toBe(true);
    }
  });

  it('keeps the D1 migrations in step with the catalog', () => {
    const older = readFileSync(new URL('../migrations/0005_blank_catalog_prices.sql', import.meta.url), 'utf8');
    const gildan = readFileSync(new URL('../migrations/0006_gildan_18000_5400_blanks.sql', import.meta.url), 'utf8');
    for (const product of blanks()) {
      const gildanProduct = product.garment === 'sweater' || product.garment === 'longsleeve';
      const sql = gildanProduct ? gildan : older;
      const active = gildanProduct ? ', active = 1' : '';
      expect(sql).toContain("'" + product.id + "'");
      for (const variant of product.variants) {
        expect(sql).toContain(
          "UPDATE variants SET name = '" + variant.name + "', blank_cost_cents = " + variant.retailPriceCents +
            ', retail_price_cents = ' + variant.retailPriceCents + active + " WHERE id = '" + variant.id + "';",
        );
      }
    }
    // Old stand-in rows (Grey, long sleeve 4XL and 5XL) are switched off, not deleted.
    expect(gildan).toContain("UPDATE variants SET active = 0 WHERE product_id = 'prd_blank_longsleeve'");
    expect(gildan).toContain("UPDATE variants SET active = 0 WHERE product_id = 'prd_blank_sweater'");
    expect(gildan).not.toMatch(/DELETE/i);
  });

  it('names the Gildan styles on quote line items', () => {
    const ls = quote({ garment: 'longsleeve', quantity: 12 });
    expect(ls.lines.map((line) => line.label).join(' ')).toContain('Gildan 5400');
    const crew = quote({ garment: 'sweater', quantity: 12 });
    expect(crew.lines.map((line) => line.label).join(' ')).toContain('Gildan 18000');
  });
});

describe('customer-visible copy', () => {
  function walk(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path, out);
      else out.push(path);
    }
    return out;
  }

  it('has no hard-coded dollar amounts in pages, components, or claims', () => {
    const root = new URL('../src/', import.meta.url).pathname;
    const files = [...walk(join(root, 'pages')), ...walk(join(root, 'components')), join(root, 'data', 'claims.json')].filter(
      (path) => existsSync(path) && /\.(astro|ts|json)$/.test(path),
    );
    const allowed = ['styleguide', 'ProductCard.astro', 'PriceTag'];
    const offenders: string[] = [];
    for (const path of files) {
      if (allowed.some((part) => path.includes(part))) continue;
      readFileSync(path, 'utf8')
        .split('\n')
        .forEach((text, index) => {
          if (/\$\s?[1-9]\d*/.test(text)) offenders.push(path.replace(root, 'src/') + ':' + (index + 1) + ' ' + text.trim().slice(0, 80));
        });
    }
    expect(offenders).toEqual([]);
  });
});
