import { formatUsd } from '../lib/pricing';
import { parseCalculatorFields, priceQuote, SIZES, type PriceResult } from '../lib/print-pricing';

const GARMENT_BY_LABEL: Record<string, string> = {
  'T-Shirts': 'tee',
  Sweaters: 'sweater',
  Hoodies: 'hoodie',
};

export type CalculatorUiState = {
  mode: 'unset' | 'inquiry' | 'calculator';
  result: PriceResult | null;
};

function field(form: HTMLFormElement, selector: string): HTMLInputElement | null {
  const node = form.querySelector(selector);
  return node instanceof HTMLInputElement ? node : null;
}

function setGroupEnabled(root: ParentNode, enabled: boolean) {
  root.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea').forEach((input) => {
    input.disabled = !enabled;
  });
}

function selectedMake(form: HTMLFormElement): string {
  const checked = form.querySelector('input[name="quote-design-type"]:checked');
  return checked instanceof HTMLInputElement ? checked.value : '';
}

function readFields(form: HTMLFormElement) {
  const sizes: Record<string, number> = {};
  for (const size of SIZES) {
    const input = form.querySelector(`[data-size-qty="${size}"]`);
    const qty = input instanceof HTMLInputElement ? Math.floor(Number(input.value || '0')) : 0;
    if (qty > 0) sizes[size] = qty;
  }
  const positions = form.querySelector('input[name="positions"]:checked');
  const method = form.querySelector('input[name="print_method"]:checked');
  const turnaround = form.querySelector('input[name="turnaround"]:checked');
  const fulfillment = form.querySelector('input[name="fulfillment"]:checked');
  const color = form.querySelector('[data-garment-color]');
  const colors = [0, 1]
    .map((slot) => form.querySelector(`[data-color-slot="${slot}"]`))
    .filter((input): input is HTMLInputElement => input instanceof HTMLInputElement && !input.disabled)
    .map((input) => input.value.trim())
    .filter(Boolean);
  return {
    garment: GARMENT_BY_LABEL[selectedMake(form)] ?? '',
    color: color instanceof HTMLSelectElement || color instanceof HTMLInputElement ? color.value : '',
    sizesJson: JSON.stringify(sizes),
    method: method instanceof HTMLInputElement ? method.value : '',
    positions: positions instanceof HTMLInputElement ? positions.value : '',
    colorsPerPosition: colors.join(','),
    artFee: field(form, '[data-art-fee]')?.checked ? 'yes' : '',
    customerSupplied: field(form, '[data-customer-supplied]')?.checked ? 'yes' : '',
    turnaround: turnaround instanceof HTMLInputElement ? turnaround.value : 'standard',
    fulfillment: fulfillment instanceof HTMLInputElement ? fulfillment.value : 'ship',
  };
}

function renderSummary(form: HTMLFormElement, result: PriceResult | null, active: boolean) {
  const box = form.querySelector('[data-quote-summary]');
  if (!(box instanceof HTMLElement)) return;
  if (!active || !result) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const lines = box.querySelector('[data-quote-lines]');
  const totals = box.querySelector('[data-quote-totals]');
  const note = box.querySelector('[data-quote-note]');
  if (lines instanceof HTMLElement) {
    if (result.needsCustomQuote || !result.lines.length) {
      lines.innerHTML = '';
    } else {
      lines.innerHTML = result.lines
        .map(
          (entry) =>
            `<li><span>${entry.label}</span><strong>${formatUsd(entry.totalCents)}</strong></li>`,
        )
        .join('');
    }
  }
  if (totals instanceof HTMLElement) {
    if (result.ok) {
      const balance =
        result.balanceCents > 0 ? `<p>Balance later ${formatUsd(result.balanceCents)}</p>` : '';
      totals.innerHTML = `<p>Subtotal ${formatUsd(result.subtotalCents)}</p><p>Total ${formatUsd(result.totalCents)}</p><p>Due now ${formatUsd(result.depositCents)}</p>${balance}<p>${result.turnaroundLabel}</p><p>${result.shippingLabel}</p>`;
    } else {
      totals.innerHTML = '';
    }
  }
  if (note instanceof HTMLElement) {
    const messages = result.ok ? result.warnings : [...result.errors, ...result.warnings];
    note.textContent = messages.join(' ');
  }
}

export function bindQuoteCalculator(form: HTMLFormElement): { getState: () => CalculatorUiState } {
  const calculator = form.querySelector('[data-calculator]');
  const inquiry = form.querySelector('[data-inquiry]');
  let state: CalculatorUiState = { mode: 'unset', result: null };

  function sync() {
    const make = selectedMake(form);
    const garment = GARMENT_BY_LABEL[make];
    const mode: CalculatorUiState['mode'] = garment ? 'calculator' : make ? 'inquiry' : 'unset';
    if (calculator instanceof HTMLElement) calculator.hidden = mode !== 'calculator';
    if (inquiry instanceof HTMLElement) inquiry.hidden = mode !== 'inquiry';
    if (calculator instanceof HTMLElement) setGroupEnabled(calculator, mode === 'calculator');
    if (inquiry instanceof HTMLElement) setGroupEnabled(inquiry, mode === 'inquiry');

    const modeInput = field(form, '[data-quote-mode]');
    if (modeInput) modeInput.value = mode === 'calculator' ? 'calculator' : 'inquiry';
    const garmentInput = field(form, '[data-garment]');
    if (garmentInput) garmentInput.value = garment ?? '';

    const positions = form.querySelector('input[name="positions"]:checked');
    const specialty = positions instanceof HTMLInputElement && positions.value === 'specialty';
    const method = form.querySelector('input[name="print_method"]:checked');
    const screen = method instanceof HTMLInputElement && method.value === 'screen';
    const colorsWrap = form.querySelector('[data-screen-colors]');
    if (colorsWrap instanceof HTMLElement) {
      const show = mode === 'calculator' && screen && !specialty;
      colorsWrap.hidden = !show;
      setGroupEnabled(colorsWrap, show);
    }
    const secondColor = form.querySelector('[data-color-slot="1"]');
    const twoPositions = positions instanceof HTMLInputElement && positions.value === '2';
    if (secondColor instanceof HTMLInputElement) {
      const wrap = secondColor.closest('[data-second-color]');
      if (wrap instanceof HTMLElement) wrap.hidden = !twoPositions;
      secondColor.disabled = !twoPositions || !(mode === 'calculator' && screen && !specialty);
    }

    const supplied = field(form, '[data-customer-supplied]');
    const material = form.querySelector('[data-supplied-material]');
    if (material instanceof HTMLElement) material.hidden = !(supplied?.checked && mode === 'calculator');

    let result: PriceResult | null = null;
    if (mode === 'calculator') {
      const fields = readFields(form);
      const sizesInput = field(form, '[data-sizes-json]');
      const colorsInput = field(form, '[data-colors]');
      if (sizesInput) sizesInput.value = fields.sizesJson;
      if (colorsInput) colorsInput.value = fields.colorsPerPosition;
      const parsed = parseCalculatorFields(fields);
      result = parsed.input ? priceQuote(parsed.input) : null;
      if (!parsed.input && parsed.error) {
        result = {
          ok: false,
          needsCustomQuote: false,
          payable: false,
          errors: [parsed.error],
          warnings: [],
          lines: [],
          subtotalCents: 0,
          totalCents: 0,
          depositCents: 0,
          balanceCents: 0,
          depositBps: 0,
          turnaround: 'standard',
          turnaroundLabel: '',
          shippingLabel: '',
          pieceCount: 0,
          method: null,
          garment: null,
        };
      }
    }
    state = { mode, result };
    renderSummary(form, result, mode === 'calculator');
  }

  form.addEventListener('input', sync);
  form.addEventListener('change', sync);
  sync();
  return {
    getState: () => state,
  };
}
