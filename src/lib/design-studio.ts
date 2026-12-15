import studio from '../data/design-studio.json';
import { PRINT_PRICING } from '../data/print-pricing';
import { getVariantById } from './catalog';
import {
  DESIGN_STUDIO_METHOD,
  PRINTED_BIG_SIZE_UPCHARGE,
  printedUnitCents,
  tierFor,
  tierLabel,
  type Garment,
} from './print-pricing';
import { formatUsd } from './pricing';

export type StudioPlacement = {
  label: string;
  widthIn: number;
  heightIn: number;
  image?: string;
  mockup: { xPct: number; yPct: number; wPct: number; hPct: number };
};

export type StudioProduct = (typeof studio.products)[number];

export function getStudioConfig() {
  return studio;
}

export function getStudioProduct(id: string): StudioProduct | undefined {
  return studio.products.find((p) => p.id === id);
}

export function printBoxPx(placement: StudioPlacement, dpi = studio.dpi) {
  return {
    width: Math.round(placement.widthIn * dpi),
    height: Math.round(placement.heightIn * dpi),
  };
}

export function displayBoxPx(placement: StudioPlacement, scale = studio.displayScale, dpi = studio.dpi) {
  const full = printBoxPx(placement, dpi);
  return {
    width: Math.max(120, Math.round(full.width * scale)),
    height: Math.max(80, Math.round(full.height * scale)),
  };
}

/** Effective DPI if artwork rendered at `naturalWidth` into a box `boxWidthIn` inches wide. */
export function effectiveDpi(naturalWidth: number, boxWidthIn: number): number {
  if (!boxWidthIn || boxWidthIn <= 0) return 0;
  return naturalWidth / boxWidthIn;
}

export function studioUnitPriceCents(productId: string): number {
  const product = getStudioProduct(productId);
  if (!product) return 0;
  const variant = getVariantById(product.variantId);
  return variant?.retailPriceCents ?? 0;
}

/** Caps and other non-tiered studio products stay at 20. Tees and hoodies follow the print price list. */
export const STUDIO_QTY_MAX = 20;
export const TEE_QTY_MAX = 999;

export function isStudioTee(product: { shape?: string } | undefined): boolean {
  return product?.shape === 'tee';
}

/** Tees and hoodies use the shared print price list. Caps do not. */
export function isStudioTiered(product: { shape?: string } | undefined): boolean {
  return product?.shape === 'tee' || product?.shape === 'hoodie';
}

export function studioGarment(product: { shape?: string } | undefined): Garment | null {
  if (product?.shape === 'hoodie') return 'hoodie';
  if (product?.shape === 'tee') return 'tee';
  return null;
}

export function teeQtyMax(product: { shape?: string } | undefined): number {
  return isStudioTiered(product) ? TEE_QTY_MAX : STUDIO_QTY_MAX;
}

export function studioPieceCents(
  product: { shape?: string } | undefined,
  input: { totalPieces: number; size: string; printPositions: number },
): number | null {
  const garment = studioGarment(product);
  if (!garment) return null;
  if (input.printPositions > 2) return null;
  const size = input.size && input.size.trim() ? input.size : 'M';
  return printedUnitCents({
    garment,
    method: DESIGN_STUDIO_METHOD,
    totalPieces: Math.max(1, Math.floor(input.totalPieces) || 1),
    size,
    positions: Math.max(1, input.printPositions || 1),
  });
}

export function studioPriceExplanation(
  shape: string | undefined,
  totalPieces: number,
  positions: number,
): string {
  const garment = shape === 'hoodie' ? 'hoodie' : shape === 'tee' ? 'tee' : null;
  if (!garment) return '';
  const total = Math.max(1, Math.floor(totalPieces) || 1);
  const tier = tierFor(DESIGN_STUDIO_METHOD, total);
  if (!tier) return '';
  const each = printedUnitCents({
    garment,
    method: DESIGN_STUDIO_METHOD,
    totalPieces: total,
    size: 'M',
    positions: 1,
  });
  const noun = garment === 'hoodie' ? 'hoodies' : 'tees';
  const parts = [
    `${tierLabel(tier)} ${noun} are ${formatUsd(each ?? tier.firstCents)} each for one print position.`,
  ];
  if (PRINTED_BIG_SIZE_UPCHARGE) {
    parts.push(`3XL and larger add ${formatUsd(PRINT_PRICING.bigSizeUpchargeCents)} on those pieces.`);
  }
  parts.push(
    positions >= 2
      ? `A second print position adds ${formatUsd(tier.secondCents)} to each piece. That fee is included.`
      : `A second print position adds ${formatUsd(tier.secondCents)} to each piece.`,
  );
  if (garment === 'hoodie') {
    parts.push(`Hoodies add ${formatUsd(PRINT_PRICING.printedGarmentAddCents.hoodie)} to the tee price.`);
  }
  parts.push('Design Studio uses direct-to-garment pricing.');
  return parts.join(' ');
}

export function sideObjectCount(raw: unknown): number {
  let value = raw;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return 0;
    }
  }
  if (!value || typeof value !== 'object') return 0;
  const objects = (value as { objects?: unknown }).objects;
  return Array.isArray(objects) ? objects.length : 0;
}

export function designedSideKeys(sides: Record<string, unknown> | null | undefined): string[] {
  if (!sides) return [];
  return Object.keys(sides).filter((key) => sideObjectCount(sides[key]) > 0);
}

export function validateStudioExport(input: {
  productId: string;
  side: string;
  attestation: boolean;
  canvasObjectCount: number;
  uploadBytes?: number;
}): { ok: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const product = getStudioProduct(input.productId);
  if (!product) errors.push('Unknown studio product.');
  if (!input.attestation) errors.push('IP attestation is required.');
  const placements = product?.placements as Record<string, unknown> | undefined;
  if (!placements?.[input.side]) {
    errors.push('Unknown print placement.');
  }
  if (input.canvasObjectCount < 1) errors.push('Add artwork or text before exporting.');
  if (input.uploadBytes && input.uploadBytes > studio.maxUploadBytes) {
    errors.push('File exceeds the 8MB upload limit.');
  }
  return { ok: errors.length === 0, errors, warnings };
}
