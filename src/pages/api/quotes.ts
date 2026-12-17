import type { APIRoute } from 'astro';
import { getDb, insertAuditEvent, newId } from '../../lib/db';
import { sendCustomerQuoteEmail, sendOwnerEmail, type EmailAttachment } from '../../lib/email';
import { formatUsd } from '../../lib/pricing';
import { parseCalculatorFields, priceQuote } from '../../lib/print-pricing';
import { buildCalculatorOwnerEmail, customerEmailFromQuote, fastTurnaroundNote, publicQuoteAck } from '../../lib/quote-email';
import { quotePublicToken, replaceQuoteLines } from '../../lib/quotes';
import { allowAction, clientAddress } from '../../lib/rate-limit';
import { turnstileError } from '../../lib/turnstile';
import { uploadRejection } from '../../lib/uploads';

export const prerender = false;

const DESIGN_TYPES = [
  'Tops',
  'Bottoms',
  'Hats',
  'Bags',
  'Something Else',
  'T-Shirts',
  'Long Sleeves',
  'Sweaters',
  'Hoodies',
  'Polo Shirts',
  'Other',
];
const TIMING_OPTIONS = ['ASAP', '7 days', '14 days', 'flexible'];
/** Current price-tier ranges first. The older range values stay valid for cached forms. */
const PIECE_RANGES = ['1-11', '12-23', '24-47', '48-99', '100+', '1-12', '13-30', '31-60', '61-100', '101+'];
const MAX_FILES = 5;
/** Keep under Resend’s email size ceiling after base64 expansion. */
const MAX_ATTACH_BYTES = 20 * 1024 * 1024;

function bytesToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function filesToAttachments(files: File[]): Promise<{
  attachments: EmailAttachment[];
  attachedNames: string[];
  skippedNames: string[];
}> {
  const attachments: EmailAttachment[] = [];
  const attachedNames: string[] = [];
  const skippedNames: string[] = [];
  let used = 0;

  for (const file of files) {
    if (used + file.size > MAX_ATTACH_BYTES) {
      skippedNames.push(file.name.slice(0, 180));
      continue;
    }
    const content = bytesToBase64(await file.arrayBuffer());
    attachments.push({
      filename: file.name.slice(0, 180) || 'design-file',
      content,
      content_type: file.type || undefined,
    });
    attachedNames.push(file.name.slice(0, 180));
    used += file.size;
  }

  return { attachments, attachedNames, skippedNames };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function text(form: FormData, key: string, max = 500): string {
  return String(form.get(key) ?? '').trim().slice(0, max);
}

const TURNAROUND_TIMING_LABEL: Record<string, string> = {
  standard: 'Standard 5–7 days',
  rush: 'Rush 2–3 days',
  same_day: 'Today',
};

const GARMENT_LABEL: Record<string, string> = {
  tee: 'T-Shirts',
  longsleeve: 'Long Sleeves',
  sweater: 'Sweaters',
  hoodie: 'Hoodies',
};

async function handleCalculatorQuote(opts: {
  request: Request;
  url: URL;
  form: FormData;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  service: string;
  notes: string;
}): Promise<Response> {
  const parsed = parseCalculatorFields({
    garment: text(opts.form, 'garment', 20),
    color: text(opts.form, 'garment_color', 40),
    sizesJson: text(opts.form, 'sizes_json', 4000),
    // The form no longer asks for a print method; estimates default to DTG.
    method: text(opts.form, 'print_method', 20) || 'dtg',
    // The quote form no longer asks for print positions (discussed by email or phone).
    // Every public request is priced as one front print; posted positions are ignored.
    positions: '1',
    placement: 'standard',
    colorsPerPosition: text(opts.form, 'colors_per_position', 80),
    artFee: text(opts.form, 'art_fee', 8),
    customerSupplied: text(opts.form, 'customer_supplied', 8),
    turnaround: text(opts.form, 'turnaround', 20),
    fulfillment: text(opts.form, 'fulfillment', 20),
  });
  if (!parsed.input) return json({ error: parsed.error || 'Check the quote details.' }, 400);

  const priced = priceQuote({ ...parsed.input, waiveScreenSetup: false, fastTurnaroundAsCustomQuote: true });
  if (!priced.needsCustomQuote && !priced.ok) {
    return json({ error: priced.errors[0] || 'This order cannot be priced yet.', errors: priced.errors }, 400);
  }

  const files = opts.form
    .getAll('design_files')
    .filter((entry): entry is File => entry instanceof File && entry.size > 0)
    .slice(0, MAX_FILES);
  for (const file of files) {
    const rejection = await uploadRejection(file);
    if (rejection) return json({ error: rejection }, 400);
  }
  const human = await turnstileError(opts.request, text(opts.form, 'cf-turnstile-response', 2048));
  if (human) return json({ error: human }, human.includes('not configured') ? 503 : 400);

  const db = await getDb();
  if (!db) return json({ error: 'Quotes need the site database. Call us and we will take the request.' }, 503);

  const id = newId('quo');
  const token = quotePublicToken();
  const { attachments, attachedNames, skippedNames } = await filesToAttachments(files);
  const designTypes = [GARMENT_LABEL[parsed.input.garment] ?? 'T-Shirts'];
  const material = text(opts.form, 'blank_material', 200);
  const payload = {
    service: opts.service,
    designTypes,
    pieces: priced.pieceCount,
    colors: parsed.color || undefined,
    providingBlanks: Boolean(parsed.input.customerSupplied),
    material: material || undefined,
    notes: opts.notes,
    calculatorInput: parsed.input,
    pricing: {
      needsCustomQuote: priced.needsCustomQuote,
      shippingLabel: priced.shippingLabel,
      turnaround: priced.turnaroundLabel,
      warnings: priced.warnings,
      errors: priced.errors,
      subtotalCents: priced.subtotalCents,
      totalCents: priced.totalCents,
      depositCents: priced.depositCents,
      balanceCents: priced.balanceCents,
      lines: priced.lines,
    },
    files: files.map((file) => ({
      name: file.name.slice(0, 180),
      size: file.size,
      type: file.type,
      emailed: attachedNames.includes(file.name.slice(0, 180)),
    })),
    filesEmailed: attachedNames,
    filesSkippedForSize: skippedNames,
  };

  const manual = priced.needsCustomQuote;
  const totalCents = manual ? 0 : priced.totalCents;
  const depositCents = manual ? 0 : priced.depositCents;
  try {
    await db
      .prepare(
        `INSERT INTO quotes (
          id, email, name, phone, status, payload_json, public_token, total_cents, deposit_cents, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`,
      )
      .bind(
        id,
        opts.email,
        `${opts.firstName} ${opts.lastName}`,
        opts.phone,
        manual ? 'open' : 'quoted',
        JSON.stringify(payload),
        token,
        totalCents,
        depositCents,
      )
      .run();
    if (!manual) {
      await replaceQuoteLines(
        db,
        id,
        priced.lines.map((entry) => ({
          label: entry.label,
          quantity: entry.quantity,
          unitCents: entry.unitCents,
        })),
      );
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message.includes('no such column') || message.includes('no such table')) {
      return json({ error: 'Quote storage is not ready yet. Call us and we will take the request.' }, 503);
    }
    throw err;
  }

  await insertAuditEvent(db, 'quote', id, manual ? 'quote_needs_pricing' : 'quote_priced', {
    email: opts.email,
    totalCents,
    depositCents,
    needsCustomQuote: manual,
  });

  const page = new URL(`/quotes/${token}/`, opts.url.origin).toString();
  const summary = [
    `Making: ${designTypes.join(', ')}`,
    parsed.color ? `Color: ${parsed.color}` : '',
    `Pieces: ${String(priced.pieceCount || 'as described')}`,
    'Positions: to be confirmed by email or phone',
    parsed.input.artFee ? 'Design help: yes' : '',
    parsed.input.customerSupplied ? 'Customer is supplying the garments' : '',
    priced.turnaroundLabel ? `Turnaround: ${priced.turnaroundLabel}` : '',
    priced.shippingLabel || '',
    fastTurnaroundNote(parsed.input.turnaround),
  ].filter(Boolean);
  const customerMail = customerEmailFromQuote({
    firstName: opts.firstName,
    summary,
    notes: opts.notes,
    quoteUrl: page,
    priced: manual ? null : priced,
  });
  const customerDelivery = await sendCustomerQuoteEmail({
    to: opts.email,
    subject: customerMail.subject,
    text: customerMail.text,
    html: customerMail.html,
  });
  const customerSent = customerDelivery.ok;
  const moneyLines = manual
    ? ['Needs custom pricing. No total was saved.']
    : [
        ...priced.lines.map(
          (entry) => `${entry.label} × ${entry.quantity} = ${formatUsd(entry.totalCents)}`,
        ),
        `Subtotal: ${formatUsd(priced.subtotalCents)}`,
        `Total: ${formatUsd(priced.totalCents)}`,
        `Deposit due: ${formatUsd(priced.depositCents)}`,
        priced.balanceCents > 0 ? `Balance: ${formatUsd(priced.balanceCents)}` : '',
        `Turnaround: ${priced.turnaroundLabel}`,
        priced.shippingLabel,
        `Quote token: ${token}`,
      ];

  await sendOwnerEmail({
    subject: manual
      ? `Custom quote needed — ${opts.firstName} ${opts.lastName}`
      : `Priced quote — ${opts.firstName} ${opts.lastName}`,
    replyTo: opts.email,
    text: buildCalculatorOwnerEmail({
      customerSent,
      customerScheduled: customerDelivery.scheduled,
      firstName: opts.firstName,
      lastName: opts.lastName,
      email: opts.email,
      phone: opts.phone,
      summary,
      notes: opts.notes,
      moneyLines,
      quoteUrl: page,
      adminUrl: `${opts.url.origin}/admin/`,
      token,
    }),
    attachments,
  });

  return json(publicQuoteAck(opts.email, customerSent));
}

const SIZE_ORDER = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];

/**
 * Polo Shirts use the size-quantity picker but have no approved price, so they stay
 * a manual quote. Reads sizes_json and returns the breakdown and total pieces.
 */
export function parsePoloSizes(raw: string): { sizes: Record<string, number>; pieces: number } | { error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw || '{}');
  } catch {
    return { error: 'Size quantities could not be read.' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { error: 'Size quantities could not be read.' };
  }
  const sizes: Record<string, number> = {};
  for (const [size, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (!SIZE_ORDER.includes(size)) return { error: 'Size quantities could not be read.' };
    const qty = Math.floor(Number(value));
    if (!Number.isFinite(qty) || qty < 0 || qty > 100000) return { error: 'Size quantities could not be read.' };
    if (qty > 0) sizes[size] = qty;
  }
  const ordered: Record<string, number> = {};
  for (const size of SIZE_ORDER) if (sizes[size]) ordered[size] = sizes[size];
  return { sizes: ordered, pieces: Object.values(ordered).reduce((sum, qty) => sum + qty, 0) };
}

export const POST: APIRoute = async ({ request, url }) => {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: 'Send the quote form as submitted.' }, 400);
  }

  if (text(form, '_gotcha')) return json({ ok: true });
  if (!allowAction(`quote:${clientAddress(request)}`, 8, 60 * 60 * 1000)) {
    return json({ error: 'Too many quote requests. Try again later or call us.' }, 429);
  }

  const firstName = text(form, 'first_name', 80);
  const lastName = text(form, 'last_name', 80);
  const phone = text(form, 'phone', 40);
  const email = text(form, 'email', 200).toLowerCase();
  const service = text(form, 'service', 80);
  const pieces = text(form, 'pieces', 10);
  const piecesRange = text(form, 'pieces_range', 20);
  const colors = text(form, 'colors', 40);
  const blanks = text(form, 'quote-providing-blanks', 8);
  const material = text(form, 'blank_material', 200);
  const notes = text(form, 'design_notes', 4000);
  const projectDescription = text(form, 'project_description', 500);
  // The inquiry path now uses the shared "How fast do you need them?" options (turnaround).
  // Older cached forms may still send timing.
  const turnaroundChoice = text(form, 'turnaround', 20).toLowerCase();
  const timing = TURNAROUND_TIMING_LABEL[turnaroundChoice] ?? text(form, 'timing', 40);
  const needByDate = text(form, 'need_by_date', 40);
  const designTypes = form
    .getAll('quote-design-type')
    .map((value) => String(value))
    .filter((value) => DESIGN_TYPES.includes(value));

  if (!firstName || !lastName || !phone) return json({ error: 'Name and phone are required.' }, 400);
  if (!email.includes('@') || !email.includes('.')) return json({ error: 'Enter a valid email address.' }, 400);
  if (text(form, 'quote_mode', 20) === 'calculator') {
    return handleCalculatorQuote({ request, url, form, firstName, lastName, phone, email, service, notes });
  }
  if (!designTypes.length) return json({ error: 'Choose at least one design type.' }, 400);
  if (designTypes.includes('Other') && !projectDescription) {
    return json({ error: 'Please describe your project.' }, 400);
  }
  if (piecesRange && !PIECE_RANGES.includes(piecesRange)) {
    return json({ error: 'Choose a valid piece range.' }, 400);
  }
  // Polo Shirts send size quantities instead of a piece range.
  const sizesJson = text(form, 'sizes_json', 4000);
  const poloSizes = designTypes.includes('Polo Shirts') && sizesJson !== '';
  let poloBreakdown: Record<string, number> | null = null;
  let pieceCount = Number(pieces);
  if (poloSizes) {
    const parsedSizes = parsePoloSizes(sizesJson);
    if ('error' in parsedSizes) return json({ error: parsedSizes.error }, 400);
    if (parsedSizes.pieces < 1) return json({ error: 'Enter a quantity for at least one size.' }, 400);
    poloBreakdown = parsedSizes.sizes;
    pieceCount = parsedSizes.pieces;
  } else if (!Number.isFinite(pieceCount) || pieceCount < 1) {
    return json({ error: 'Enter how many pieces you need.' }, 400);
  }
  if (
    timing &&
    !TIMING_OPTIONS.includes(timing) &&
    !Object.values(TURNAROUND_TIMING_LABEL).includes(timing)
  ) {
    return json({ error: 'Choose a valid timing option.' }, 400);
  }
  if (blanks && blanks !== 'yes' && blanks !== 'no') {
    return json({ error: 'Say whether you will provide the blanks.' }, 400);
  }
  if (blanks === 'yes' && !material) return json({ error: 'Enter the material of your blanks.' }, 400);

  const files = form
    .getAll('design_files')
    .filter((entry): entry is File => entry instanceof File && entry.size > 0)
    .slice(0, MAX_FILES);
  for (const file of files) {
    const rejection = await uploadRejection(file);
    if (rejection) return json({ error: rejection }, 400);
  }
  const human = await turnstileError(request, text(form, 'cf-turnstile-response', 2048));
  if (human) return json({ error: human }, human.includes('not configured') ? 503 : 400);

  const db = await getDb();
  if (!db) return json({ error: 'Quotes need the site database. Call us and we will take the request.' }, 503);

  const id = newId('quo');
  const token = quotePublicToken();
  const { attachments, attachedNames, skippedNames } = await filesToAttachments(files);
  const payload = {
    service,
    designTypes,
    projectDescription: projectDescription || undefined,
    pieces: pieceCount,
    piecesRange: poloBreakdown ? undefined : piecesRange || undefined,
    sizes: poloBreakdown ?? undefined,
    timing: timing || undefined,
    needByDate: needByDate || undefined,
    colors,
    providingBlanks: blanks === 'yes' ? true : blanks === 'no' ? false : null,
    material: material || undefined,
    notes,
    files: files.map((file) => ({
      name: file.name.slice(0, 180),
      size: file.size,
      type: file.type,
      emailed: attachedNames.includes(file.name.slice(0, 180)),
    })),
    filesEmailed: attachedNames,
    filesSkippedForSize: skippedNames,
  };

  try {
    await db
      .prepare(
        `INSERT INTO quotes (
          id, email, name, phone, status, payload_json, public_token, updated_at
        ) VALUES (?, ?, ?, ?, 'open', ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`,
      )
      .bind(id, email, `${firstName} ${lastName}`, phone, JSON.stringify(payload), token)
      .run();
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message.includes('no such column') || message.includes('no such table')) {
      return json({ error: 'Quote storage is not ready yet. Call us and we will take the request.' }, 503);
    }
    throw err;
  }

  await insertAuditEvent(db, 'quote', id, 'quote_submitted', {
    email,
    service,
    filesAttached: attachedNames.length,
  });

  const page = new URL(`/quotes/${token}/`, url.origin).toString();
  const fileLines = (() => {
    if (!files.length) return ['No files attached.'];
    const lines = [
      attachedNames.length
        ? `Design files attached to this email (${attachedNames.length}): ${attachedNames.join(', ')}`
        : 'Design files were uploaded but could not be attached (size limit).',
    ];
    if (skippedNames.length) {
      lines.push(
        `Could not attach (too large for email): ${skippedNames.join(', ')}. Ask the customer to resend those files.`,
      );
    }
    return lines;
  })();

  const inquirySummary = [
    service ? `Service: ${service}` : '',
    `Making: ${designTypes.join(', ')}`,
    projectDescription ? `Project: ${projectDescription}` : '',
    poloBreakdown
      ? `Sizes: ${Object.entries(poloBreakdown).map(([size, qty]) => `${size} × ${qty}`).join(', ')}`
      : piecesRange
        ? `Piece range: ${piecesRange}`
        : '',
    poloBreakdown ? `Total pieces: ${pieceCount}` : `Pieces: ${pieceCount}`,
    timing ? `Timing: ${timing}` : '',
    text(form, 'art_fee', 8).toLowerCase() === 'yes' ? 'Design help or artwork cleanup: yes' : '',
    fastTurnaroundNote(turnaroundChoice),
    needByDate ? `Need by: ${needByDate}` : '',
    colors ? `Colors: ${colors}` : '',
    blanks === 'yes' || blanks === 'no' ? `Providing blanks: ${blanks}` : '',
    text(form, 'customer_supplied', 8).toLowerCase() === 'yes' ? 'Customer is supplying the garments' : '',
    material ? `Material: ${material}` : '',
  ].filter(Boolean);
  const customerMail = customerEmailFromQuote({
    firstName,
    summary: inquirySummary,
    notes,
    quoteUrl: page,
    priced: null,
  });
  const customerDelivery = await sendCustomerQuoteEmail({
    to: email,
    subject: customerMail.subject,
    text: customerMail.text,
    html: customerMail.html,
  });
  const customerSent = customerDelivery.ok;

  await sendOwnerEmail({
    subject: `New quote request — ${firstName} ${lastName}`,
    replyTo: email,
    text: [
      customerSent
        ? customerDelivery.scheduled
          ? 'Customer quote email is scheduled to go out about 5 minutes after this request.'
          : 'Customer quote email was sent right away (scheduling was not accepted).'
        : `Customer email FAILED for ${email}. The request was saved. Follow up manually: ${page}`,
      `${firstName} ${lastName}`,
      email,
      phone,
      ...inquirySummary,
      notes ? `Notes: ${notes}` : '',
      ...fileLines,
      '',
      'No price yet. This request needs a manual quote.',
      `Build the quote: ${url.origin}/admin/`,
      `Customer page: ${page}`,
    ]
      .filter(Boolean)
      .join('\n'),
    attachments,
  });

  return json(publicQuoteAck(email, customerSent));
};
