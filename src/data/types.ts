// Domain types mirror replica/schema.sql. Money is integer minor units (cents).
export type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'HKD';

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  role: string;
  billingEmail: string;
  billingAddress: string;
  vatTaxId: string;
  notes: string;
  /** Brand has an account on the platform. Drives instant-payout eligibility. */
  onPlatform: boolean;
}

export type ProspectStage =
  | 'to_pitch' | 'pitched' | 'in_conversation' | 'negotiating' | 'confirmed' | 'follow_up';
export interface Prospect {
  id: string;
  brandName: string;
  clientId?: string;
  source: 'outbound' | 'inbound';
  stage: ProspectStage;
  contactPlatform: string;
  priority: 'low' | 'medium' | 'high';
  followUpDate?: string;
  notes: string;
  archived: boolean;
}

export type DealStatus =
  | 'confirmed' | 'in_progress' | 'due_soon' | 'overdue'
  | 'completed' | 'cancelled' | 'invoiced' | 'paid';
export type ContractStatus = 'not_required' | 'not_sent' | 'sent' | 'signed' | 'declined';
export interface Deal {
  id: string;
  clientId: string;
  prospectId?: string;
  brandName: string;
  campaignTitle: string;
  pricingType: 'fixed' | 'per_deliverable';
  currency: Currency;
  dealTotalCents: number;
  contractStatus: ContractStatus;
  usage: { organic: boolean; paidAds: boolean; whitelisting: boolean; fullBuyout: boolean };
  exclusivity: 'none' | 'has';
  referenceLinks: string[];
  notes: string;
  status: DealStatus;
}

export type Platform =
  | 'instagram' | 'tiktok' | 'youtube' | 'youtube_shorts'
  | 'facebook' | 'pinterest' | 'x_twitter' | 'linkedin';
export type ContentType = 'reel' | 'story' | 'post' | 'carousel' | 'photo';
export type DeliverableStatus = 'to_do' | 'in_progress' | 'submitted' | 'approved' | 'posted';
export interface Deliverable {
  id: string;
  dealId: string;
  platforms: Platform[];
  contentType: ContentType;
  title: string;
  rateCents: number;
  currency: Currency;
  draftDueDate: string;
  postDate: string;
  revisionLimit: number;
  revisionsCount: number;
  status: DeliverableStatus;
  needsAttention: boolean;
  notes: string;
}

export type InvoiceStatus = 'draft' | 'sent' | 'overdue' | 'partial' | 'paid' | 'voided';
export type PaymentTerms = 'due_on_receipt' | 'net_7' | 'net_15' | 'net_30' | 'net_60' | 'net_90';
export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
}
export interface Invoice {
  id: string;
  clientId: string;
  dealId?: string;
  invoiceNumber: string;
  issueDate: string;
  paymentTerms: PaymentTerms;
  dueDate: string;
  currency: Currency;
  taxRate: number;
  /** Flat discount in minor units, applied before tax. Mirrors AllScale's Discount row. */
  discountCents: number;
  clientNotes: string;
  status: InvoiceStatus;
  lineItems: LineItem[];
  amountPaidCents: number;
  sentAt?: string;
  paidAt?: string;
  /** Creator-side payout state, independent of whether the brand has paid. */
  payoutStatus: PayoutStatus;
  /** Token for the no-login payment link. Absent until a link is generated. */
  paymentLinkToken?: string;
  paymentLinkCreatedAt?: string;
  /** Fee rate charged for instant payout, as a fraction (0.025 = 2.5%). */
  instantFeeRate?: number;
  /** Fee actually withheld when the instant advance was settled. */
  instantFeeCents?: number;
  /** Set when the invoice was created from an uploaded PDF (filename only in demo). */
  attachmentName?: string;
  /** When the creator actually received an instant advance. */
  payoutSettledAt?: string;
}

/** Creator payout: when the creator actually receives the money. */
export type PayoutStatus = 'pending' | 'instant_requested' | 'settled';

// ---------- Feature 1: AI script generation ----------
export type ScriptGoal = 'awareness' | 'conversion' | 'unboxing' | 'review';
export type ScriptTone = 'professional' | 'friendly' | 'playful' | 'urgent';
export type ScriptDuration = 15 | 30 | 60 | 90;

export interface StoryboardShot {
  shot: number;
  timeRange: string;
  visual: string;
  dialogue: string;
  caption: string;
  bRoll: string;
}

export interface ScriptVersion {
  id: string;
  title: string;
  hooks: string[];
  body: string;
  cta: string;
  hashtags: string[];
  shots: StoryboardShot[];
}

export interface ScriptBrief {
  platform: Platform;
  contentType: ContentType;
  duration: ScriptDuration;
  goal: ScriptGoal;
  tone: ScriptTone;
  sellingPoints: string;
  bannedWords: string;
  referenceLinks: string;
}

export interface ScriptRecord {
  id: string;
  createdAt: string;
  dealId?: string;
  deliverableId?: string;
  brief: ScriptBrief;
  versions: ScriptVersion[];
}

// ---------- Feature 2: deal messaging + AI assistant ----------
export type MessageAuthor = 'creator' | 'brand' | 'system';
export interface Message {
  id: string;
  /** A thread belongs to a deal or, before conversion, to a prospect. */
  dealId?: string;
  prospectId?: string;
  author: MessageAuthor;
  authorName: string;
  body: string;
  createdAt: string;
  /** Set when the text came from an AI draft the creator chose to send. */
  fromAiDraft?: boolean;
  attachmentName?: string;
}

export type AiAction = 'brand_analysis' | 'negotiate' | 'coach' | 'summarise';
export interface AiSuggestion {
  id: string;
  /** Assistant notes attach to a deal or to a pre-deal prospect thread. */
  dealId?: string;
  prospectId?: string;
  action: AiAction;
  title: string;
  lines: string[];
  /** Draft text offered for the composer. Never sent automatically. */
  draft?: string;
  /** For negotiate: suggested range in minor units. */
  rangeLowCents?: number;
  rangeHighCents?: number;
  createdAt: string;
}

// ---------- Feature 3: payment links ----------
export type PayMethod = 'card' | 'ach' | 'apple_pay';
export interface PaymentLink {
  token: string;
  invoiceId: string;
  createdAt: string;
  expiresAt: string;
  status: 'active' | 'paid' | 'revoked' | 'expired';
  paidAt?: string;
  payMethod?: PayMethod;
}

export interface Expense {
  id: string;
  transactionName: string;
  date: string;
  amountCents: number;
  currency: Currency;
  dealId?: string;
  category: string;
  notes: string;
  hasReceipt: boolean;
}

export interface BusinessProfile {
  businessName: string;
  fullName: string;
  taxIdVatNumber: string;
  businessEmail: string;
  phoneNumber: string;
  website: string;
  country: string;
  city: string;
  postalCode: string;
  streetAddress: string;
}

export interface PaymentMethod {
  id: string;
  label: string;
  bankName: string;
  accountType: 'checking' | 'savings';
  routingNumber: string;
  accountLast4: string;
}

export interface NotificationSettings {
  emailUpcomingDeliverables: boolean;
  emailOverdueDeliverables: boolean;
  emailOverdueInvoices: boolean;
  emailInvoiceReminders: boolean;
  inappProspects: boolean;
  inappDeals: boolean;
  inappDeliverables: boolean;
  inappInvoices: boolean;
}
