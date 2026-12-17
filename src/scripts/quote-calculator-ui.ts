/**
 * Field handling for /request-quote/. Does not import the price list.
 * The server recomputes every total. These checks never show a dollar amount.
 * The form no longer asks for a print method, garment color, or delivery.
 * Rush / same-day ("Today") requests are never blocked here; the server prices
 * them when eligible and otherwise saves them as a manual quote.
 */

const SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'] as const;

const GARMENT_BY_LABEL: Record<string, string> = {
  'T-Shirts': 'tee',
  'Long Sleeves': 'longsleeve',
  Sweaters: 'sweater',
  Hoodies: 'hoodie',
};

/**
 * Polo Shirts use the same size-quantity picker as the priced garments, but there
 * is no approved polo price, so they are submitted as an inquiry (manual quote).
 */
const SIZE_PICKER_INQUIRY = new Set(['Polo Shirts']);

export type CalculatorUiState = {
  mode: 'unset' | 'inquiry' | 'calculator';
  blocked: boolean;
  message: string;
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

function sizeTotal(form: HTMLFormElement): { sizes: Record<string, number>; pieces: number } {
  const sizes: Record<string, number> = {};
  for (const size of SIZES) {
    const input = form.querySelector(`[data-size-qty="${size}"]`);
    const qty = input instanceof HTMLInputElement ? Math.floor(Number(input.value || '0')) : 0;
    if (qty > 0) sizes[size] = qty;
  }
  return { sizes, pieces: Object.values(sizes).reduce((sum, qty) => sum + qty, 0) };
}

export function bindQuoteCalculator(form: HTMLFormElement): { getState: () => CalculatorUiState } {
  const calculator = form.querySelector('[data-calculator]');
  const inquiry = form.querySelector('[data-inquiry]');
  let state: CalculatorUiState = { mode: 'unset', blocked: false, message: '' };

  function sync() {
    const make = selectedMake(form);
    const garment = GARMENT_BY_LABEL[make];
    const sizePicker = Boolean(garment) || SIZE_PICKER_INQUIRY.has(make);
    const mode: CalculatorUiState['mode'] = sizePicker ? 'calculator' : make ? 'inquiry' : 'unset';
    if (calculator instanceof HTMLElement) calculator.hidden = mode !== 'calculator';
    if (inquiry instanceof HTMLElement) inquiry.hidden = mode !== 'inquiry';
    if (calculator instanceof HTMLElement) setGroupEnabled(calculator, mode === 'calculator');
    if (inquiry instanceof HTMLElement) setGroupEnabled(inquiry, mode === 'inquiry');

    const modeInput = field(form, '[data-quote-mode]');
    // Only priced garments go to the calculator endpoint. Polo sizes go to the inquiry path.
    if (modeInput) modeInput.value = garment ? 'calculator' : 'inquiry';
    const garmentInput = field(form, '[data-garment]');
    if (garmentInput) garmentInput.value = garment ?? '';

    const supplied = field(form, '[data-customer-supplied]');
    const material = form.querySelector('[data-supplied-material]');
    if (material instanceof HTMLElement) material.hidden = !(supplied?.checked && mode === 'calculator');

    let next: CalculatorUiState = { mode, blocked: false, message: '' };
    if (mode === 'calculator') {
      const { sizes, pieces } = sizeTotal(form);
      const sizesInput = field(form, '[data-sizes-json]');
      if (sizesInput) sizesInput.value = JSON.stringify(sizes);
      if (pieces < 1) next = { mode, blocked: true, message: 'Enter a quantity for at least one size.' };
    }
    state = next;
  }

  form.addEventListener('input', sync);
  form.addEventListener('change', sync);
  sync();
  return {
    getState: () => state,
  };
}
