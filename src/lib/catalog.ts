import seed from '../data/catalog.seed.json';
import blanksData from '../data/blanks.json';
import { formatUsd, vendorCutCents } from './pricing';
import { blankUnitCents, type Garment } from './print-pricing';

// Unprinted blanks come from src/data/blanks.json (brand, style, colors) and are priced
// from src/data/print-pricing.ts. Products with a brand and style (Gildan 18000 and 5400) use real
// supplier colors and sizes; the rest still use stand-in colors until a supplier is named.

export type Lane = 'local' | 'broker';

export type Vendor = {
  id: string;
  slug: string;
  name: string;
  email?: string | null;
};

export type CatalogVariant = {
  id: string;
  sku?: string;
  name: string;
  size?: string | null;
  color?: string | null;
  lane: Lane;
  blankCostCents: number;
  retailPriceCents: number;
};

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  vendorId: string;
  vendor: Vendor;
  vendorCutBps: number;
  blankCostCents: number;
  /** Set for unprinted blanks sold from the shop. */
  garment?: Garment;
  /** Blank supplier brand, for example Gildan. Null until a supplier is named. */
  brand?: string | null;
  /** Blank supplier style number, for example 5000. Null until a supplier is named. */
  style?: string | null;
  /** Color shown in the product photo. Other colors share that photo until more images are added. */
  photoColor?: string | null;
  imageUrl?: string | null;
  hoverImageUrl?: string | null;
  galleryUrls?: string[];
  variants: CatalogVariant[];
};

function mapSeed(): { vendors: Vendor[]; products: CatalogProduct[] } {
  const vendors: Vendor[] = seed.vendors.map((v) => ({
    id: v.id,
    slug: v.slug,
    name: v.name,
    email: v.email ?? null,
  }));
  const byId = new Map(vendors.map((v) => [v.id, v]));

  const products: CatalogProduct[] = seed.products.map((p) => {
    const vendor = byId.get(p.vendorId);
    if (!vendor) throw new Error(`Seed catalog missing vendor ${p.vendorId} for ${p.id}`);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      category: p.category,
      vendorId: p.vendorId,
      vendor,
      vendorCutBps: p.vendorCutBps,
      blankCostCents: p.blankCostCents,
      garment: (p as { garment?: Garment }).garment,
      imageUrl: p.imageUrl,
      hoverImageUrl: (p as { hoverImageUrl?: string | null }).hoverImageUrl ?? null,
      galleryUrls:
        (p as { galleryUrls?: string[] }).galleryUrls ??
        (p.imageUrl ? [p.imageUrl] : []),
      variants: p.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        name: v.name,
        size: v.size,
        color: v.color,
        lane: (v.lane as Lane) || 'local',
        blankCostCents: v.blankCostCents,
        retailPriceCents: v.retailPriceCents,
      })),
    };
  });

  products.push(...mapBlanks(byId));
  return { vendors, products };
}

type BlankColor = { name: string; code: string; hex?: string };
type BlankProduct = {
  id: string;
  idKey: string;
  slug: string;
  garment: Garment;
  name: string;
  skuCode: string;
  description: string;
  imageUrl: string;
  brand: string | null;
  style: string | null;
  /** Sizes for this style. Omit to use the shared list in blanks.json. */
  sizes?: string[];
  /** Color the product photo shows. */
  photoColor?: string | null;
  colors: BlankColor[];
};

/** Lowercase, spaces to underscores, so ids stay URL and HTML safe ("Sport Grey" -> "sport_grey"). */
export function blankColorSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

function mapBlanks(vendors: Map<string, Vendor>): CatalogProduct[] {
  const vendor = vendors.get(blanksData.vendorId);
  if (!vendor) throw new Error(`Seed catalog missing vendor ${blanksData.vendorId} for blanks`);
  return (blanksData.products as BlankProduct[]).map((p) => {
    const variants: CatalogVariant[] = [];
    for (const size of p.sizes ?? blanksData.sizes) {
      for (const color of p.colors) {
        // Stand-in blank cost equals the retail price until supplier costs are entered.
        const cents = blankUnitCents(p.garment, size);
        variants.push({
          id: `var_${p.idKey}_${size.toLowerCase()}_${blankColorSlug(color.name)}`,
          sku: `BLK-${p.skuCode}-${size}-${color.code}`,
          name: `${p.name} / ${size} / ${color.name}`,
          size,
          color: color.name,
          lane: 'local',
          blankCostCents: cents,
          retailPriceCents: cents,
        });
      }
    }
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      category: 'blanks',
      vendorId: vendor.id,
      vendor,
      vendorCutBps: 0,
      blankCostCents: blankUnitCents(p.garment, 'S'),
      garment: p.garment,
      brand: p.brand,
      style: p.style,
      photoColor: p.photoColor ?? null,
      imageUrl: p.imageUrl,
      hoverImageUrl: null,
      galleryUrls: [p.imageUrl],
      variants,
    };
  });
}

let cache: { vendors: Vendor[]; products: CatalogProduct[] } | null = null;

function ensure() {
  if (!cache) cache = mapSeed();
  return cache;
}

export function listVendors(): Vendor[] {
  return ensure().vendors;
}

export function listProducts(category?: string): CatalogProduct[] {
  const products = ensure().products;
  if (!category || category === 'all') return products;
  return products.filter((p) => p.category === category);
}

export function getProductBySlug(slug: string): CatalogProduct | undefined {
  return listProducts().find((p) => p.slug === slug);
}

export function getVariantById(id: string): (CatalogVariant & { product: CatalogProduct }) | undefined {
  for (const product of listProducts()) {
    const variant = product.variants.find((v) => v.id === id);
    if (variant) return { ...variant, product };
  }
  return undefined;
}

export function isVariantId(id: string): boolean {
  return Boolean(getVariantById(id));
}

export function productCardPrice(product: CatalogProduct): string {
  const cents = Math.min(...product.variants.map((v) => v.retailPriceCents));
  return formatUsd(cents);
}

export function lineVendorCutCents(product: CatalogProduct, retailLineCents: number): number {
  return vendorCutCents(retailLineCents, product.vendorCutBps);
}
