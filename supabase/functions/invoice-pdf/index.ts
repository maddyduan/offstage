// GET /api/invoices/[id]/pdf — Pro-gated. Renders a simple PDF from the
// invoice snapshot + Business Profile using pdf-lib (pure JS, no headless
// browser). Uses a system font so it works without shipping font files.
import { PDFDocument, StandardFonts, rgb } from 'npm:pdf-lib@1';
import { fail } from '../_shared/cors.ts';
import { adminClient, requireUserId, assertOwned, isPro } from '../_shared/server.ts';

const money = (cents: number, currency: string) =>
  `${currency} ${(cents / 100).toFixed(2)}`;

Deno.serve(async (req) => {
  try {
    const userId = await requireUserId(req);
    if (!userId) return fail('unauthorized', 401);
    const id = new URL(req.url).searchParams.get('id');
    if (!id) return fail('missing id', 400);
    const admin = adminClient();
    if (!(await isPro(admin, userId))) return fail('Pro plan required', 403);
    if (!(await assertOwned(admin, 'invoices', id, userId))) return fail('not found', 404);

    const { data: inv } = await admin.from('invoices')
      .select('*, clients(name, billing_email, billing_address), business_profiles!invoices_user_id_fkey(business_name, full_name, street_address, city, postal_code, country, tax_id_vat_number, business_email)')
      .eq('id', id).single();
    if (!inv) return fail('not found', 404);
    const { data: items } = await admin.from('invoice_line_items')
      .select('description, quantity, unit_price_cents').eq('invoice_id', id).order('sort_order');

    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const page = pdf.addPage([595, 842]); // A4
    const { width, height } = page.getSize();
    const dark = rgb(0.06, 0.09, 0.17);
    const muted = rgb(0.4, 0.45, 0.52);
    const blue = rgb(0.08, 0.36, 0.99);
    let y = height - 64;

    page.drawText('INVOICE', { x: 48, y, size: 26, font: bold, color: blue });
    y -= 26;
    const biz = (inv as Record<string, unknown>).business_profiles as Record<string, string> | null;
    page.drawText(String(biz?.business_name ?? 'Offstage'), { x: 48, y, size: 12, font: bold, color: dark });
    y -= 16;
    for (const line of [biz?.street_address, biz?.city, biz?.postal_code, biz?.country].filter(Boolean)) {
      page.drawText(String(line), { x: 48, y, size: 9, font, color: muted }); y -= 12;
    }
    if (biz?.tax_id_vat_number) {
      page.drawText(`Tax ID: ${biz.tax_id_vat_number}`, { x: 48, y, size: 9, font, color: muted }); y -= 12;
    }

    y -= 16;
    page.drawText(`Invoice ${inv.invoice_number}`, { x: 48, y, size: 14, font: bold, color: dark });
    page.drawText(`Issued: ${inv.issue_date}`, { x: 340, y, size: 10, font, color: muted }); y -= 14;
    page.drawText(`Due: ${inv.due_date}`, { x: 340, y, size: 10, font, color: muted }); y -= 14;
    const client = (inv as Record<string, unknown>).clients as Record<string, string> | null;
    page.drawText(`Bill to: ${client?.name ?? ''}`, { x: 48, y, size: 10, font, color: dark }); y -= 24;

    page.drawLine({ start: { x: 48, y }, end: { x: width - 48, y }, thickness: 1, color: rgb(0.85, 0.87, 0.9) });
    y -= 20;
    page.drawText('Description', { x: 48, y, size: 9, font: bold, color: muted });
    page.drawText('Qty', { x: 330, y, size: 9, font: bold, color: muted });
    page.drawText('Amount', { x: 420, y, size: 9, font: bold, color: muted });
    y -= 16;
    for (const li of items ?? []) {
      page.drawText(li.description.slice(0, 46), { x: 48, y, size: 10, font, color: dark });
      page.drawText(String(li.quantity), { x: 330, y, size: 10, font, color: dark });
      page.drawText(money(li.unit_price_cents, inv.currency), { x: 420, y, size: 10, font, color: dark });
      y -= 16;
    }
    y -= 12;
    page.drawText(`Subtotal: ${money(inv.subtotal_cents, inv.currency)}`, { x: 380, y, size: 10, font, color: dark }); y -= 14;
    page.drawText(`Tax: ${money(inv.tax_cents, inv.currency)}`, { x: 380, y, size: 10, font, color: dark }); y -= 14;
    page.drawText(`Total: ${money(inv.total_cents, inv.currency)}`, { x: 380, y, size: 12, font: bold, color: dark });

    if (inv.client_notes) {
      y -= 40;
      page.drawText('Notes', { x: 48, y, size: 9, font: bold, color: muted }); y -= 14;
      page.drawText(String(inv.client_notes).slice(0, 400), { x: 48, y, size: 9, font, color: dark });
    }

    const bytes = await pdf.save();
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${inv.invoice_number}.pdf"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (err) {
    console.error('invoice-pdf error', err);
    return fail('pdf generation failed', 500);
  }
});
