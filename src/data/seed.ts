// Seed data for the fake data layer. All names/copy are invented for the clone.
import type {
  Client, Prospect, Deal, Deliverable, Invoice, Expense,
  BusinessProfile, PaymentMethod, NotificationSettings,
  ScriptRecord, Message, AiSuggestion, PaymentLink,
} from './types';

export const seedClients: Client[] = [
  { id: 'c1', name: 'Sarah Kim', email: 'sarah@northwind.co', phone: '+1 415 555 0132', company: 'Northwind', role: 'Brand Manager', billingEmail: 'ap@northwind.co', billingAddress: '120 Market St, San Francisco, CA 94103', vatTaxId: 'US-84-2910345', notes: 'Prefers async updates over calls.', onPlatform: true },
  { id: 'c2', name: 'Marcus Lee', email: 'marcus@peakmotion.io', phone: '+44 20 7946 0812', company: 'Peak Motion', role: 'Marketing Lead', billingEmail: 'finance@peakmotion.io', billingAddress: '18 Camden High St, London NW1 0JH', vatTaxId: 'GB-221 8840 19', notes: '', onPlatform: false },
  { id: 'c3', name: 'Priya Raman', email: 'priya@lumenlabs.com', phone: '+1 212 555 0177', company: 'Lumen Labs', role: 'CMO', billingEmail: 'billing@lumenlabs.com', billingAddress: '88 Hudson St, New York, NY 10013', vatTaxId: '', notes: 'Net-30 strictly.', onPlatform: true },
  { id: 'c4', name: 'Tom Baker', email: 'tom@fieldandform.com', phone: '+61 2 5550 1198', company: 'Field & Form', role: 'Founder', billingEmail: 'tom@fieldandform.com', billingAddress: '40 Oxford St, Sydney NSW 2000', vatTaxId: '', notes: '', onPlatform: false },
];

export const seedProspects: Prospect[] = [
  { id: 'p1', brandName: 'Atlas Coffee', clientId: 'c1', source: 'inbound', stage: 'in_conversation', contactPlatform: 'Instagram', priority: 'high', followUpDate: '2026-12-12', notes: 'Wants a 3-reel series for the winter launch.', archived: false },
  { id: 'p2', brandName: 'Vertex Audio', source: 'outbound', stage: 'to_pitch', contactPlatform: 'LinkedIn', priority: 'medium', followUpDate: '2026-12-15', notes: '', archived: false },
  { id: 'p3', brandName: 'Bloom Skincare', clientId: 'c3', source: 'inbound', stage: 'negotiating', contactPlatform: 'TikTok', priority: 'high', followUpDate: '2026-12-10', notes: 'Usage rights are the sticking point.', archived: false },
  { id: 'p4', brandName: 'Orbit Travel', source: 'outbound', stage: 'pitched', contactPlatform: 'Email', priority: 'low', notes: '', archived: false },
];

export const seedDeals: Deal[] = [
  { id: 'd1', clientId: 'c1', brandName: 'Northwind', campaignTitle: 'Winter Collection Launch', pricingType: 'per_deliverable', currency: 'USD', dealTotalCents: 100000, contractStatus: 'signed', usage: { organic: true, paidAds: true, whitelisting: false, fullBuyout: false }, exclusivity: 'has', referenceLinks: ['https://example.com/brief/northwind'], notes: 'Exclusive in the beverage category for 30 days.', status: 'confirmed' },
  { id: 'd2', clientId: 'c2', brandName: 'Peak Motion', campaignTitle: 'Autumn Gear Reel', pricingType: 'fixed', currency: 'USD', dealTotalCents: 240000, contractStatus: 'sent', usage: { organic: true, paidAds: false, whitelisting: false, fullBuyout: false }, exclusivity: 'none', referenceLinks: [], notes: '', status: 'in_progress' },
  { id: 'd3', clientId: 'c3', brandName: 'Lumen Labs', campaignTitle: 'Product Unboxing', pricingType: 'per_deliverable', currency: 'USD', dealTotalCents: 85000, contractStatus: 'signed', usage: { organic: true, paidAds: true, whitelisting: true, fullBuyout: false }, exclusivity: 'none', referenceLinks: [], notes: '', status: 'invoiced' },
  { id: 'd4', clientId: 'c4', brandName: 'Field & Form', campaignTitle: 'Studio Tour', pricingType: 'fixed', currency: 'USD', dealTotalCents: 120000, contractStatus: 'not_required', usage: { organic: true, paidAds: false, whitelisting: false, fullBuyout: false }, exclusivity: 'none', referenceLinks: [], notes: '', status: 'paid' },
];

export const seedDeliverables: Deliverable[] = [
  { id: 'dl1', dealId: 'd1', platforms: ['instagram', 'tiktok'], contentType: 'reel', title: 'Winter collection teaser', rateCents: 60000, currency: 'USD', draftDueDate: '2026-12-09', postDate: '2026-12-14', revisionLimit: 2, revisionsCount: 0, status: 'in_progress', needsAttention: false, notes: '' },
  { id: 'dl2', dealId: 'd1', platforms: ['instagram'], contentType: 'carousel', title: 'Product detail carousel', rateCents: 40000, currency: 'USD', draftDueDate: '2026-12-16', postDate: '2026-12-20', revisionLimit: 1, revisionsCount: 0, status: 'to_do', needsAttention: false, notes: '' },
  { id: 'dl3', dealId: 'd2', platforms: ['tiktok'], contentType: 'reel', title: 'Autumn gear in the wild', rateCents: 240000, currency: 'USD', draftDueDate: '2026-12-06', postDate: '2026-12-11', revisionLimit: 2, revisionsCount: 1, status: 'submitted', needsAttention: true, notes: 'Draft overdue by 2 days.' },
  { id: 'dl4', dealId: 'd3', platforms: ['youtube'], contentType: 'post', title: 'Unboxing walkthrough', rateCents: 85000, currency: 'USD', draftDueDate: '2026-12-18', postDate: '2026-12-22', revisionLimit: 1, revisionsCount: 0, status: 'approved', needsAttention: false, notes: '' },
  { id: 'dl5', dealId: 'd4', platforms: ['instagram'], contentType: 'story', title: 'Studio tour story set', rateCents: 120000, currency: 'USD', draftDueDate: '2026-11-28', postDate: '2026-12-02', revisionLimit: 0, revisionsCount: 0, status: 'posted', needsAttention: false, notes: '' },
];

export const seedInvoices: Invoice[] = [
  { id: 'i1', clientId: 'c1', dealId: 'd1', invoiceNumber: 'INV-2026-0001', issueDate: '2026-12-01', paymentTerms: 'net_30', dueDate: '2026-12-31', currency: 'USD', taxRate: 0, discountCents: 0, clientNotes: 'Thank you for the collaboration!', status: 'sent', lineItems: [{ id: 'li1', description: 'Winter collection teaser', quantity: 1, unitPriceCents: 60000 }, { id: 'li2', description: 'Product detail carousel', quantity: 1, unitPriceCents: 40000 }], amountPaidCents: 0, sentAt: '2026-12-01T10:00:00Z', payoutStatus: 'pending' },
  { id: 'i2', clientId: 'c2', dealId: 'd2', invoiceNumber: 'INV-2026-0002', issueDate: '2026-11-20', paymentTerms: 'net_15', dueDate: '2026-12-05', currency: 'USD', taxRate: 0, discountCents: 0, clientNotes: '', status: 'overdue', lineItems: [{ id: 'li3', description: 'Autumn gear in the wild', quantity: 1, unitPriceCents: 240000 }], amountPaidCents: 0, sentAt: '2026-11-20T09:00:00Z', payoutStatus: 'pending' },
  { id: 'i3', clientId: 'c3', dealId: 'd3', invoiceNumber: 'INV-2026-0003', issueDate: '2026-12-05', paymentTerms: 'net_30', dueDate: '2027-01-04', currency: 'USD', taxRate: 0.08, discountCents: 0, clientNotes: '', status: 'partial', lineItems: [{ id: 'li4', description: 'Unboxing walkthrough', quantity: 1, unitPriceCents: 85000 }], amountPaidCents: 40000, sentAt: '2026-12-05T14:00:00Z', payoutStatus: 'pending' },
  { id: 'i4', clientId: 'c4', dealId: 'd4', invoiceNumber: 'INV-2026-0004', issueDate: '2026-11-10', paymentTerms: 'net_30', dueDate: '2026-12-10', currency: 'USD', taxRate: 0, discountCents: 0, clientNotes: '', status: 'paid', lineItems: [{ id: 'li5', description: 'Studio tour story set', quantity: 1, unitPriceCents: 120000 }], amountPaidCents: 120000, sentAt: '2026-11-10T08:00:00Z', paidAt: '2026-11-28T16:00:00Z', payoutStatus: 'settled' },
  { id: 'i5', clientId: 'c2', invoiceNumber: 'INV-2026-0005', issueDate: '2026-12-07', paymentTerms: 'net_30', dueDate: '2027-01-06', currency: 'USD', taxRate: 0, discountCents: 0, clientNotes: '', status: 'draft', lineItems: [], amountPaidCents: 0, payoutStatus: 'pending' },
  // Due on the demo's "today" (2026-12-08) so the payments hub always has a
  // same-day collection to act on, from a brand that is on the platform.
  { id: 'i6', clientId: 'c3', invoiceNumber: 'INV-2026-0006', issueDate: '2026-11-23', paymentTerms: 'net_15', dueDate: '2026-12-08', currency: 'USD', taxRate: 0, discountCents: 0, clientNotes: '', status: 'sent', lineItems: [{ id: 'li6', description: 'Paid ads licence — 60 days', quantity: 1, unitPriceCents: 45000 }], amountPaidCents: 0, sentAt: '2026-11-23T09:00:00Z', payoutStatus: 'pending' },
];

export const seedExpenses: Expense[] = [
  { id: 'e1', transactionName: 'Meta Ads – Winter campaign', date: '2026-12-03', amountCents: 45000, currency: 'USD', dealId: 'd1', category: 'Advertising', notes: '', hasReceipt: true },
  { id: 'e2', transactionName: 'Ring light rental', date: '2026-11-29', amountCents: 12000, currency: 'USD', dealId: 'd2', category: 'Equipment', notes: '', hasReceipt: false },
  { id: 'e3', transactionName: 'Studio day rate', date: '2026-11-18', amountCents: 80000, currency: 'USD', dealId: 'd4', category: 'Production', notes: '', hasReceipt: true },
];

export const seedBusinessProfile: BusinessProfile = {
  businessName: '', fullName: 'Maddy Duan', taxIdVatNumber: '',
  businessEmail: 'maddyduan@gmail.com', phoneNumber: '', website: '',
  country: '', city: '', postalCode: '', streetAddress: '',
};

export const seedPaymentMethods: PaymentMethod[] = [
  { id: 'pm1', label: 'my account', bankName: 'Chase', accountType: 'checking', routingNumber: '021000021', accountLast4: '4821' },
];

export const seedNotificationSettings: NotificationSettings = {
  emailUpcomingDeliverables: true,
  emailOverdueDeliverables: true,
  emailOverdueInvoices: true,
  emailInvoiceReminders: false,
  inappProspects: true,
  inappDeals: true,
  inappDeliverables: true,
  inappInvoices: true,
};

// ---------- Feature 1: AI scripts (demo output, no model call) ----------
export const seedScripts: ScriptRecord[] = [
  {
    id: 'sc1',
    createdAt: '2026-12-08T09:20:00Z',
    dealId: 'd1',
    deliverableId: 'dl1',
    brief: {
      platform: 'instagram', contentType: 'reel', duration: 30, goal: 'awareness', tone: 'friendly',
      sellingPoints: 'Thermal lining keeps you warm at -10°C\nWater-repellent outer shell\nHood detaches for milder days',
      bannedWords: 'cheap, budget',
      referenceLinks: 'https://example.com/brief/northwind',
    },
    versions: [{
      id: 'v1',
      title: 'Winter collection teaser — 30s Reel',
      hooks: [
        'I wore this jacket in -10°C so you do not have to.',
        'Three layers, one jacket, zero shivering.',
        'The hood comes off. The warmth stays on.',
      ],
      body: [
        '[0:00–0:03] Hook on camera, jacket zipped to the chin, breath visible.',
        '[0:03–0:10] Walk outside, snow on the ground. "It is minus ten right now and I am genuinely comfortable."',
        '[0:10–0:18] Close-up on the thermal lining, hand running across the fabric. "This is the layer doing the work."',
        '[0:18–0:24] Detach the hood, shrug. "And when it warms up, the hood comes off."',
        '[0:24–0:30] Back to camera, walking away. "Winter, sorted."',
      ].join('\n'),
      cta: 'Link in bio — the winter collection is live now.',
      hashtags: ['#winterstyle', '#coldweather', '#outdoorwear', '#reelstyle'],
      shots: [
        { shot: 1, timeRange: '0:00–0:03', visual: 'Tight on face, jacket zipped, breath visible', dialogue: 'I wore this jacket in -10°C so you do not have to.', caption: 'I wore this in -10°C', bRoll: 'None — hold on subject' },
        { shot: 2, timeRange: '0:03–0:10', visual: 'Wide shot walking outdoors, snow underfoot', dialogue: 'It is minus ten right now and I am genuinely comfortable.', caption: 'minus ten, comfortable', bRoll: 'Wide establishing shot of the street' },
        { shot: 3, timeRange: '0:10–0:18', visual: 'Macro on the lining, hand moving across fabric', dialogue: 'This is the layer doing the work.', caption: 'thermal lining', bRoll: 'Product macro, slow push-in' },
        { shot: 4, timeRange: '0:18–0:24', visual: 'Mid shot, hands detaching the hood', dialogue: 'And when it warms up, the hood comes off.', caption: 'detachable hood', bRoll: 'Hands-only insert' },
        { shot: 5, timeRange: '0:24–0:30', visual: 'Back to camera, walking away', dialogue: 'Winter, sorted.', caption: 'Winter, sorted.', bRoll: 'Tracking shot from behind' },
      ],
    }],
  },
  {
    id: 'sc2',
    createdAt: '2026-12-07T15:05:00Z',
    dealId: 'd3',
    deliverableId: 'dl4',
    brief: {
      platform: 'youtube', contentType: 'post', duration: 60, goal: 'unboxing', tone: 'professional',
      sellingPoints: 'Battery lasts 14 hours\nCharges to 80% in 30 minutes\nTwo-year warranty',
      bannedWords: '',
      referenceLinks: '',
    },
    versions: [{
      id: 'v1',
      title: 'Product unboxing — 60s YouTube',
      hooks: [
        'Fourteen hours of battery. I tested every one of them.',
        'Unboxing the device that claims a two-day battery.',
        'Here is what is actually in the box.',
      ],
      body: [
        '[0:00–0:05] Hook: hold the sealed box to camera.',
        '[0:05–0:15] Open the box, show contents one by one.',
        '[0:15–0:30] First power-on, screen lights up.',
        '[0:30–0:50] Battery test: timer running on screen, cut to result.',
        '[0:50–1:00] Close: product on desk, warranty card visible.',
      ].join('\n'),
      cta: 'Full review in the description — link below.',
      hashtags: ['#unboxing', '#techreview', '#batterytest'],
      shots: [
        { shot: 1, timeRange: '0:00–0:05', visual: 'Sealed box held to camera', dialogue: 'Fourteen hours of battery. I tested every one of them.', caption: '14 hours claimed', bRoll: 'None' },
        { shot: 2, timeRange: '0:05–0:15', visual: 'Top-down, contents laid out', dialogue: 'Here is what is actually in the box.', caption: 'in the box', bRoll: 'Top-down flat lay' },
        { shot: 3, timeRange: '0:15–0:30', visual: 'Device powering on, screen glow', dialogue: 'First power-on, and it wakes instantly.', caption: 'first power-on', bRoll: 'Screen close-up' },
        { shot: 4, timeRange: '0:30–0:50', visual: 'Timer on screen, then cut to result', dialogue: 'I ran it down to zero. Fourteen hours, twelve minutes.', caption: '14h 12m', bRoll: 'Timer overlay' },
        { shot: 5, timeRange: '0:50–1:00', visual: 'Product on desk, warranty card visible', dialogue: 'Two-year warranty, and that is the whole pitch.', caption: '2-year warranty', bRoll: 'Slow pull-back' },
      ],
    }],
  },
];

// ---------- Feature 2: deal messages + AI suggestions ----------
export const seedMessages: Message[] = [
  { id: 'm1', dealId: 'd1', author: 'brand', authorName: 'Sarah Kim', body: 'Hi! Love the first draft. Could we turn the reel into two shorter cuts instead of one 30s?', createdAt: '2026-12-08T10:02:00Z' },
  { id: 'm2', dealId: 'd1', author: 'creator', authorName: 'Maddy Duan', body: 'Sure — two 15s cuts work. That is the same total runtime, so the rate stays the same.', createdAt: '2026-12-08T10:14:00Z' },
  { id: 'm3', dealId: 'd1', author: 'system', authorName: 'System', body: 'Quote updated: $1,000.00 → $1,150.00 (2 × 15s cuts)', createdAt: '2026-12-08T10:15:00Z' },
  { id: 'm4', dealId: 'd1', author: 'brand', authorName: 'Sarah Kim', body: 'We also need paid ads rights for 60 days. Can you include that?', createdAt: '2026-12-08T10:31:00Z' },
  { id: 'm5', dealId: 'd2', author: 'brand', authorName: 'Marcus Lee', body: 'Draft is two days late — any update? We are launching Friday.', createdAt: '2026-12-08T09:00:00Z' },
  { id: 'm6', dealId: 'd3', author: 'brand', authorName: 'Priya Raman', body: 'Partial payment of $400 is on its way. The rest follows net-30.', createdAt: '2026-12-08T08:30:00Z' },
];

export const seedAiSuggestions: AiSuggestion[] = [
  {
    id: 'ai1', dealId: 'd1', action: 'brand_analysis', title: 'Brand analysis — Northwind',
    lines: [
      'Category: beverage / lifestyle. On-platform brand — pays through the platform, instant payout available.',
      'History with you: 1 deal, $1,000 total, signed contract, paid on time previously.',
      'Payment terms: net-30. Typical for this brand size.',
      'Negotiation room: moderate. They asked for a scope change (1 reel → 2 cuts) plus paid ads rights — both are billable.',
    ],
    createdAt: '2026-12-08T10:35:00Z',
  },
  {
    id: 'ai2', dealId: 'd1', action: 'negotiate', title: 'Suggested range — Northwind',
    lines: [
      'Current deal total: $1,000.00 for 1 reel, organic only.',
      'Scope added: 2 cuts instead of 1, plus 60-day paid ads rights.',
      'Paid ads is a separate licence — it is not included in the base rate.',
      'Comparable deals in your history average $1,180 for a similar scope.',
    ],
    draft: 'Happy to do two 15s cuts — same total runtime, so that part is no change. For 60-day paid ads rights I would add $250, which brings the total to $1,250. I can send the updated quote now if that works.',
    rangeLowCents: 115000, rangeHighCents: 130000,
    createdAt: '2026-12-08T10:36:00Z',
  },
  {
    id: 'ai3', dealId: 'd1', action: 'coach', title: 'What to say next',
    lines: [
      'They have asked for two things at once. Answer the easy one first (the cuts) to show goodwill.',
      'Then price the licence separately, so the increase reads as a new item rather than a price hike.',
      'Keep the tone collaborative — they said "love the first draft", which is a buying signal.',
    ],
    draft: 'Two 15s cuts is easy — I will have them over by Thursday. On paid ads: I price that separately as a 60-day licence. Want me to add it to the quote?',
    createdAt: '2026-12-08T10:37:00Z',
  },
  {
    id: 'ai4', dealId: 'd1', action: 'summarise', title: 'Conversation summary',
    lines: [
      'Brand asked to split the 30s reel into two 15s cuts. You agreed at no change in rate.',
      'Brand then requested 60-day paid ads rights. Not yet priced.',
      'Open item: quote the paid ads licence and send the updated total.',
    ],
    createdAt: '2026-12-08T10:38:00Z',
  },
  {
    id: 'ai5', dealId: 'd2', action: 'coach', title: 'What to say next',
    lines: [
      'The draft is 2 days overdue and the brand has a Friday launch. Time pressure is on their side.',
      'Offer a firm date rather than an apology — a date is what they need.',
      'The invoice for this deal is already overdue. Consider linking payment to delivery.',
    ],
    draft: 'Thanks for the patience — the draft lands Wednesday at 6pm, ahead of your Friday launch. I will send it here as soon as it is ready.',
    createdAt: '2026-12-08T09:05:00Z',
  },
  {
    id: 'ai6', dealId: 'd2', action: 'negotiate', title: 'Suggested range — Peak Motion',
    lines: [
      'Current deal total: $2,400.00, fixed price, contract sent but not signed.',
      'The contract is unsigned and the invoice is already overdue — payment risk is high.',
      'This brand is not on the platform, so no instant payout is available.',
      'Recommendation: get the contract signed before the next deliverable.',
    ],
    draft: 'Before I send the next cut, could we get the agreement signed? The first invoice is past due and I would like to keep things moving on both sides.',
    rangeLowCents: 240000, rangeHighCents: 260000,
    createdAt: '2026-12-08T09:06:00Z',
  },
];

// ---------- Feature 3: payment links ----------
export const seedPaymentLinks: PaymentLink[] = [
  { token: 'demo-northwind-0001', invoiceId: 'i1', createdAt: '2026-12-08T11:00:00Z', expiresAt: '2026-12-31T23:59:59Z', status: 'active' },
];
