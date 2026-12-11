// Server-side input validation. Every route validates before touching the DB.
// Using zod from npm keeps the schemas identical in spirit across all functions.
import { z } from 'npm:zod@3';

export const uuid = z.string().uuid();
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');
export const cents = z.number().int().nonnegative();
export const currency = z.string().regex(/^[A-Z]{3}$/, 'expected ISO-4217 code');
export const notes = z.string().max(5000).optional();

export const createClientSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.union([z.string().email(), z.literal('')]).optional(),
  company: z.string().max(200).optional(),
  billingEmail: z.union([z.string().email(), z.literal('')]).optional(),
  billingAddress: z.string().max(500).optional(),
  vatTaxId: z.string().max(100).optional(),
  notes,
});

export const createProspectSchema = z.object({
  brandName: z.string().min(1).max(200),
  clientId: uuid.optional().nullable(),
  source: z.enum(['outbound', 'inbound']).default('outbound'),
  stage: z.enum(['to_pitch', 'pitched', 'in_conversation', 'negotiating', 'confirmed', 'follow_up']).default('to_pitch'),
  contactPlatform: z.string().max(100).optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  followUpDate: isoDate.optional().nullable(),
  notes,
});

export const createDealSchema = z.object({
  clientId: uuid,
  prospectId: uuid.optional().nullable(),
  brandName: z.string().min(1).max(200),
  campaignTitle: z.string().max(200).optional(),
  pricingType: z.enum(['fixed', 'per_deliverable']).default('fixed'),
  currency: currency.default('USD'),
  dealTotalCents: cents.default(0),
  contractStatus: z.enum(['not_required', 'not_sent', 'sent', 'signed', 'declined']).default('not_required'),
  usageOrganic: z.boolean().default(true),
  usagePaidAds: z.boolean().default(false),
  usageWhitelisting: z.boolean().default(false),
  usageFullBuyout: z.boolean().default(false),
  exclusivity: z.enum(['none', 'has']).default('none'),
  referenceLinks: z.array(z.string().url()).max(50).default([]),
  notes,
});

export const createDeliverableSchema = z.object({
  dealId: uuid,
  platforms: z.array(z.enum(['instagram', 'tiktok', 'youtube', 'youtube_shorts', 'facebook', 'pinterest', 'x_twitter', 'linkedin'])).min(1).max(8),
  contentType: z.enum(['reel', 'story', 'post', 'carousel', 'photo']).optional(),
  title: z.string().max(200).optional(),
  rateCents: cents.default(0),
  currency: currency.default('USD'),
  draftDueDate: isoDate.optional().nullable(),
  postDate: isoDate.optional().nullable(),
  revisionLimit: z.number().int().nonnegative().max(100).default(0),
  notes,
}).refine((d) => !d.draftDueDate || !d.postDate || d.draftDueDate <= d.postDate, {
  message: 'draftDueDate must be on or before postDate',
});

export const lineItemSchema = z.object({
  description: z.string().min(1).max(300),
  quantity: z.number().positive().max(100000),
  unitPriceCents: cents,
});

export const createInvoiceSchema = z.object({
  clientId: uuid,
  dealId: uuid.optional().nullable(),
  paymentMethodId: uuid.optional().nullable(),
  issueDate: isoDate,
  paymentTerms: z.enum(['due_on_receipt', 'net_7', 'net_15', 'net_30', 'net_60', 'net_90']).default('net_30'),
  currency: currency.default('USD'),
  taxRate: z.number().min(0).max(0.9999).default(0),
  clientNotes: z.string().max(5000).optional(),
  lineItems: z.array(lineItemSchema).min(1).max(200),
});

export const paymentSchema = z.object({
  amountCents: cents.refine((v) => v > 0, 'amount must be positive'),
});

export const expenseSchema = z.object({
  dealId: uuid.optional().nullable(),
  transactionName: z.string().min(1).max(200),
  date: isoDate,
  amountCents: cents,
  currency: currency.default('USD'),
  category: z.string().min(1).max(100),
  notes,
});

export const paymentMethodSchema = z.object({
  label: z.string().min(1).max(100),
  bankName: z.string().min(1).max(150),
  accountType: z.enum(['checking', 'savings']).default('checking'),
  routingNumber: z.string().regex(/^\d{9}$/, 'routing number must be 9 digits'),
  accountNumber: z.string().regex(/^\d{4,17}$/, 'account number must be 4-17 digits'),
});

export const notificationSettingsSchema = z.object({
  emailUpcomingDeliverables: z.boolean(),
  emailOverdueDeliverables: z.boolean(),
  emailOverdueInvoices: z.boolean(),
  emailInvoiceReminders: z.boolean(),
  inappProspects: z.boolean(),
  inappDeals: z.boolean(),
  inappDeliverables: z.boolean(),
  inappInvoices: z.boolean(),
});

export function parseOrThrow<T>(schema: z.ZodType<T>, body: unknown): T {
  return schema.parse(body);
}
