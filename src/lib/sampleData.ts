import { calculateReadinessScore } from './scoring';
import type { BriefDocument, SampleSeedInput } from './types';

export const SAMPLE_INPUTS: SampleSeedInput[] = [
  {
    key: 'careplus',
    label: 'CarePlus Clinic Booking App',
    clientName: 'CarePlus Health',
    projectTitle: 'CarePlus Clinic Booking App',
    projectType: 'Mobile MVP',
    summaryTag: 'Vague WhatsApp dump · 5 gaps',
    rawInput:
      'Hi! We need a mobile friendly website/app for our dental clinic ASAP. Patients should be able to book appointments, maybe pay online later, see doctors list and call us directly. Something clean like Practo but simpler. Budget is flexible depending on what you quote, we want to launch next month before our new branch opens. Also need Google Maps and WhatsApp chat button. Let me know cost by tomorrow!',
  },
  {
    key: 'kalacraft',
    label: 'KalaCraft D2C Store Redesign',
    clientName: 'KalaCraft Studio',
    projectTitle: 'KalaCraft D2C Store Redesign',
    projectType: 'Store Redesign',
    summaryTag: 'Discovery email · payment gap',
    rawInput:
      "Following up on our call. We want to redesign our handmade ceramics store to feel more premium and increase mobile checkout conversions. We have around ₹1.8L–₹2.2L budget approved. Need homepage, product catalog with glaze filters, cart drawer, and Instagram feed embed. We'll send new photography by Week 2. Not sure yet whether we're sticking with Razorpay or switching to Stripe. Target launch is Q2 (around 6 weeks). Blog and email newsletter automation can wait for Phase 2.",
  },
  {
    key: 'pulsetrack',
    label: 'PulseTrack SaaS MVP',
    clientName: 'PulseTrack Labs',
    projectTitle: 'PulseTrack SaaS MVP',
    projectType: 'SaaS MVP',
    summaryTag: 'Clean founder note · 91/100',
    rawInput:
      'Building an MVP web app for small agencies to track weekly team capacity and client retainers. Budget capped at $8,500. Timeline: 5 weeks hard stop before investor demo day. Must include: Google OAuth login, project dashboard, weekly hour logging table, CSV export, and manager summary view. Explicitly OUT OF SCOPE for v1: SSO/SAML, Slack bot, mobile native app, automated invoicing. All copy and brand palette will be provided by our founder on Day 1.',
  },
];

export function buildSeededBriefs(ownerId: string): BriefDocument[] {
  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600 * 1000).toISOString();

  const kalaCraft: BriefDocument = {
    id: 'kalacraft-d2c-redesign',
    ownerId,
    shareId: '',
    title: 'KalaCraft D2C Store Redesign',
    clientName: 'KalaCraft Studio',
    projectType: 'Store Redesign',
    status: 'needs_review',
    readinessScore: 72,
    strictness: 'balanced',
    rawInput: SAMPLE_INPUTS[1].rawInput,
    createdAt: hoursAgo(38),
    updatedAt: hoursAgo(4),
    executiveSummary:
      'Elevate the handmade ceramics storefront to a premium editorial experience optimized for mobile checkout conversions, with phased Phase 2 deferral of blog and email automation.',
    goals: [
      'Create a premium storefront aesthetic reflecting handcrafted ceramics quality',
      'Increase mobile checkout conversion rate across product and cart flows',
      'Streamline product discovery using glaze-type collection filters',
    ],
    targetAudience:
      'Design-conscious mobile shoppers purchasing artisan homeware and ceramics online.',
    budgetRange: '₹1.8L–₹2.2L',
    deadline: 'Q2 (around 6 weeks)',
    deliverables: [
      {
        id: 'kc-del-1',
        title: 'Editorial Homepage Redesign',
        description: 'High-contrast hero, featured glaze collections, and craft story layout.',
        owner: 'agency',
        included: true,
      },
      {
        id: 'kc-del-2',
        title: 'Product Catalog with Glaze Filters',
        description: 'Filterable collection grid with variant swatch previews.',
        owner: 'agency',
        included: true,
      },
      {
        id: 'kc-del-3',
        title: 'Slide-Over Cart Drawer & Checkout Polish',
        description: 'Fast mobile-first cart drawer reducing checkout drop-off.',
        owner: 'agency',
        included: true,
      },
      {
        id: 'kc-del-4',
        title: 'Instagram Feed Embed',
        description: 'Curated visual gallery synced near the storefront footer.',
        owner: 'shared',
        included: true,
      },
      {
        id: 'kc-del-5',
        title: 'Fresh Product Photography',
        description: 'High-res product photos supplied by KalaCraft Studio by Week 2.',
        owner: 'client',
        included: true,
      },
    ],
    outOfScope: [
      'Blog publishing & editorial CMS module (Phase 2)',
      'Email newsletter automation flows (Phase 2)',
    ],
    milestones: [
      {
        id: 'kc-ms-1',
        phase: 'Discovery & UX Audit',
        targetWindow: 'Week 1',
        output: 'Mobile checkout audit, payment decision, and sitemap sign-off',
        completed: true,
      },
      {
        id: 'kc-ms-2',
        phase: 'Visual Storefront Mockups',
        targetWindow: 'Week 2',
        output: 'Homepage, filterable catalog, and cart drawer prototypes',
        completed: false,
      },
      {
        id: 'kc-ms-3',
        phase: 'Store Build & Gateway Setup',
        targetWindow: 'Week 3–5',
        output: 'Staging storefront integrated with chosen payment gateway',
        completed: false,
      },
      {
        id: 'kc-ms-4',
        phase: 'QA & Launch',
        targetWindow: 'Week 6',
        output: 'Checkout testing, mobile speed optimization, and live launch',
        completed: false,
      },
    ],
    risks: [
      {
        id: 'kc-rsk-1',
        title: 'Unconfirmed payment gateway (Razorpay vs. Stripe)',
        level: 'medium',
        mitigation: 'Lock gateway selection during Week 1 before checkout engineering begins.',
      },
      {
        id: 'kc-rsk-2',
        title: 'Week 2 photography delivery dependency',
        level: 'medium',
        mitigation: 'Use placeholder aspect frames during design; enforce handoff date for QA launch.',
      },
    ],
    gapQuestions: [
      {
        id: 'kc-gap-1',
        category: 'tech',
        question: 'Will checkout launch on Razorpay or migrate to Stripe for v1?',
        answered: false,
        answer: '',
      },
      {
        id: 'kc-gap-2',
        category: 'timeline',
        question: 'Is Q2 launch tied to a specific campaign date or mobile checkout deadline?',
        answered: false,
        answer: '',
      },
      {
        id: 'kc-gap-3',
        category: 'brand',
        question: 'Will edited high-resolution photography arrive in Week 2 with SKU labels?',
        answered: false,
        answer: '',
      },
    ],
    hasApproval: false,
    approvalName: '',
    approvalNote: '',
    approvalAt: '',
  };
  kalaCraft.readinessScore = calculateReadinessScore(kalaCraft).score;

  const pulseTrack: BriefDocument = {
    id: 'pulsetrack-saas-mvp',
    ownerId,
    shareId: '',
    title: 'PulseTrack SaaS MVP',
    clientName: 'PulseTrack Labs',
    projectType: 'SaaS MVP',
    status: 'ready',
    readinessScore: 91,
    strictness: 'strict',
    rawInput: SAMPLE_INPUTS[2].rawInput,
    createdAt: hoursAgo(72),
    updatedAt: hoursAgo(12),
    executiveSummary:
      'Deliver a focused 5-week SaaS MVP enabling small agencies to log weekly team hours, monitor client retainers, and export CSV summaries prior to investor demo day.',
    goals: [
      'Ship a demo-ready agency capacity and retainer tracker in 5 weeks',
      'Enable rapid weekly hour logging and CSV reporting for managers',
      'Protect the investor demo schedule with explicit v1 out-of-scope boundaries',
    ],
    targetAudience:
      'Founders and delivery leads at 5–30 person agencies managing recurring client retainers.',
    budgetRange: '$8,500',
    deadline: '5 weeks hard stop (investor demo day)',
    deliverables: [
      {
        id: 'pt-del-1',
        title: 'Google OAuth Login',
        description: 'Workspace sign-in with role-scoped agency session.',
        owner: 'agency',
        included: true,
      },
      {
        id: 'pt-del-2',
        title: 'Project & Retainer Dashboard',
        description: 'At-a-glance utilization vs. retainer budget view.',
        owner: 'agency',
        included: true,
      },
      {
        id: 'pt-del-3',
        title: 'Weekly Hour Logging Table',
        description: 'Fast tabular logging by project, member, and week.',
        owner: 'agency',
        included: true,
      },
      {
        id: 'pt-del-4',
        title: 'CSV Export & Manager Summary',
        description: 'One-click downloadable utilization report for client billing.',
        owner: 'agency',
        included: true,
      },
      {
        id: 'pt-del-5',
        title: 'Copy & Brand Palette',
        description: 'Final UI copy and color tokens provided on Day 1.',
        owner: 'client',
        included: true,
      },
    ],
    outOfScope: [
      'SSO / SAML enterprise authentication',
      'Slack bot notifications',
      'Native mobile applications (iOS / Android)',
      'Automated invoicing & payment collection',
    ],
    milestones: [
      {
        id: 'pt-ms-1',
        phase: 'Scope Lock & Architecture',
        targetWindow: 'Week 1',
        output: 'Data schema, OAuth flow, and brand token import',
        completed: true,
      },
      {
        id: 'pt-ms-2',
        phase: 'Dashboard & Logging UI',
        targetWindow: 'Week 2',
        output: 'Clickable project overview and weekly logging grid',
        completed: true,
      },
      {
        id: 'pt-ms-3',
        phase: 'Core Build & CSV Export',
        targetWindow: 'Week 3–4',
        output: 'Live auth, persistent logging, and manager summary view',
        completed: false,
      },
      {
        id: 'pt-ms-4',
        phase: 'QA & Investor Demo Launch',
        targetWindow: 'Week 5',
        output: 'Seeded demo environment, QA sign-off, and live deploy',
        completed: false,
      },
    ],
    risks: [
      {
        id: 'pt-rsk-1',
        title: 'Fixed 5-week investor demo deadline',
        level: 'low',
        mitigation: 'Strict v1 freeze already signed; any late requests move to post-demo backlog.',
      },
    ],
    gapQuestions: [
      {
        id: 'pt-gap-1',
        category: 'stakeholders',
        question: 'Confirm the founder is the single sign-off owner for demo milestones.',
        answered: true,
        answer: 'Confirmed — founder reviews every Friday at 3 PM.',
      },
      {
        id: 'pt-gap-2',
        category: 'brand',
        question: 'Have Day 1 copy and brand palette tokens been uploaded?',
        answered: true,
        answer: 'Yes, final palette and headline copy received.',
      },
      {
        id: 'pt-gap-3',
        category: 'scope',
        question: 'Should CSV export include billable hourly rate calculations?',
        answered: false,
        answer: '',
      },
    ],
    hasApproval: false,
    approvalName: '',
    approvalNote: '',
    approvalAt: '',
  };
  pulseTrack.readinessScore = calculateReadinessScore(pulseTrack).score;

  const carePlus: BriefDocument = {
    id: 'careplus-clinic-booking',
    ownerId,
    shareId: '',
    title: 'CarePlus Clinic Booking App',
    clientName: 'CarePlus Health',
    projectType: 'Mobile MVP',
    status: 'draft',
    readinessScore: 48,
    strictness: 'strict',
    rawInput: SAMPLE_INPUTS[0].rawInput,
    createdAt: hoursAgo(10),
    updatedAt: hoursAgo(1),
    executiveSummary:
      'Initial intake parsed from WhatsApp for a mobile-friendly dental clinic appointment booking site ahead of a new branch opening.',
    goals: [
      'Launch a mobile-friendly dental appointment booking experience',
      'Let patients browse the doctors directory and call directly',
    ],
    targetAudience: 'Local dental patients booking clinic visits from mobile browsers.',
    budgetRange: 'Not specified',
    deadline: 'Not specified (flagged as urgent/vague)',
    deliverables: [
      {
        id: 'cp-del-1',
        title: 'Appointment Booking Flow',
        description: 'Mobile-friendly slot selection and confirmation request.',
        owner: 'agency',
        included: true,
      },
      {
        id: 'cp-del-2',
        title: 'Doctors Directory & Direct Call',
        description: 'List of clinic dentists with tap-to-call action.',
        owner: 'agency',
        included: true,
      },
      {
        id: 'cp-del-3',
        title: 'Google Maps & WhatsApp Button',
        description: 'Clinic branch map embed and quick WhatsApp inquiry link.',
        owner: 'agency',
        included: true,
      },
    ],
    outOfScope: [],
    milestones: [
      {
        id: 'cp-ms-1',
        phase: 'Discovery & Scope Lock',
        targetWindow: 'Week 1',
        output: 'Confirm budget, exact branch launch date, and payment scope',
        completed: false,
      },
    ],
    risks: [
      {
        id: 'cp-rsk-1',
        title: 'Missing approved budget ceiling ("flexible")',
        level: 'high',
        mitigation: 'Provide tiered estimate options only after confirming budget band.',
      },
      {
        id: 'cp-rsk-2',
        title: 'Practo-level benchmark expectation vs. rapid launch',
        level: 'high',
        mitigation: 'Scope a lean booking request form for v1 rather than a full marketplace.',
      },
      {
        id: 'cp-rsk-3',
        title: 'Urgent ASAP / tomorrow quote timeline',
        level: 'medium',
        mitigation: 'Set realistic 4–5 week delivery plan with buffer before branch opening.',
      },
    ],
    gapQuestions: [
      {
        id: 'cp-gap-1',
        category: 'budget',
        question: 'What is your approved budget range or ceiling for this project?',
        answered: false,
        answer: '',
      },
      {
        id: 'cp-gap-2',
        category: 'timeline',
        question: 'What is the exact opening date for the new branch?',
        answered: false,
        answer: '',
      },
      {
        id: 'cp-gap-3',
        category: 'scope',
        question: 'Should online payment collection be included in v1 or deferred to Phase 2?',
        answered: false,
        answer: '',
      },
      {
        id: 'cp-gap-4',
        category: 'tech',
        question: 'Do you need real-time calendar sync or email/WhatsApp booking requests?',
        answered: false,
        answer: '',
      },
      {
        id: 'cp-gap-5',
        category: 'brand',
        question: 'Do you have clinic logo, doctor headshots, and branch address ready?',
        answered: false,
        answer: '',
      },
    ],
    hasApproval: false,
    approvalName: '',
    approvalNote: '',
    approvalAt: '',
  };
  carePlus.readinessScore = calculateReadinessScore(carePlus).score;

  return [carePlus, kalaCraft, pulseTrack];
}
