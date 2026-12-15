/**
 * Field handling for /request-quote/. Does not import the price list.
 * The server recomputes every total. These checks only mirror eligibility
 * messages (screen minimum, rush / same-day) and never show a dollar amount.
 */

const SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'] as const;
const SCREEN_MIN_PIECES = 24;
const FAST_MAX_PIECES = 24;

const GARMENT_BY_LABEL: Record<string, string> = {
  'T-Shirts': 'tee',
  'Long Sleeves': 'longsleeve',
  Sweaters: 'sweater',
  Hoodies: 'hoodie',
};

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
    pieces: Object.values(sizes).reduce((sum, qty) => sum + qty, 0),
    method: method instanceof HTMLInputElement ? method.value : '',
    positions: positions instanceof HTMLInputElement ? positions.value : '',
    colorsPerPosition: colors.join(','),
    artFee: field(form, '[data-art-fee]')?.checked ? 'yes' : '',
    customerSupplied: field(form, '[data-customer-supplied]')?.checked ? 'yes' : '',
    turnaround: turnaround instanceof HTMLInputElement ? turnaround.value : 'standard',
    fulfillment: fulfillment instanceof HTMLInputElement ? fulfillment.value : 'ship',
  };
}

function validate(fields: ReturnType<typeof readFields>): { blocked: boolean; message: string } {
  const specialty = fields.positions === 'specialty';
  if (!fields.method) return { blocked: true, message: 'Choose a print method.' };
  if (fields.pieces < 1) return { blocked: true, message: 'Enter a quantity for at least one size.' };
  if (specialty) {
    return {
      blocked: false,
      message: "This placement needs a custom quote. We'll email you to follow up.",
    };
  }
  if (fields.method === 'screen' && fields.pieces < SCREEN_MIN_PIECES) {
    return { blocked: true, message: 'Screen printing starts at 24 pieces.' };
  }
  if (fields.method === 'screen') {
    const colors = fields.colorsPerPosition.split(',').filter(Boolean);
    const needed = fields.positions === '2' ? 2 : 1;
    if (colors.length < needed || colors.some((count) => Number(count) < 1)) {
      return { blocked: true, message: 'Enter the number of ink colors for each screen position.' };
    }
  }
  if (
    (fields.turnaround === 'rush' || fields.turnaround === 'same_day') &&
    (fields.method === 'screen' || fields.pieces > FAST_MAX_PIECES)
  ) {
    const name = fields.turnaround === 'rush' ? 'Rush' : 'Same-day';
    return { blocked: true, message: `${name} is only available for DTG and DTF, up to 24 pieces.` };
  }
  return { blocked: false, message: "We'll email your itemized quote after you submit. Nothing is charged yet." };
}

function renderNote(form: HTMLFormElement, message: string, active: boolean) {
  const box = form.querySelector('[data-quote-summary]');
  const note = form.querySelector('[data-quote-note]');
  if (box instanceof HTMLElement) box.hidden = !active;
  if (note instanceof HTMLElement) note.textContent = active ? message : '';
}

export function bindQuoteCalculator(form: HTMLFormElement): { getState: () => CalculatorUiState } {
  const calculator = form.querySelector('[data-calculator]');
  const inquiry = form.querySelector('[data-inquiry]');
  let state: CalculatorUiState = { mode: 'unset', blocked: false, message: '' };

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

    let next: CalculatorUiState = { mode, blocked: false, message: '' };
    if (mode === 'calculator') {
      const fields = readFields(form);
      const sizesInput = field(form, '[data-sizes-json]');
      const colorsInput = field(form, '[data-colors]');
      if (sizesInput) sizesInput.value = fields.sizesJson;
      if (colorsInput) colorsInput.value = fields.colorsPerPosition;
      const check = validate(fields);
      next = { mode, blocked: check.blocked, message: check.message };
    }
    state = next;
    renderNote(form, next.message, mode === 'calculator');
  }

  form.addEventListener('input', sync);
  form.addEventListener('change', sync);
  sync();
  return {
    getState: () => state,
  };
}
