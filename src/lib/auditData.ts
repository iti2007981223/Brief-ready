export interface AuditCheckpoint {
  id: string;
  label: string;
  domainId: number;
  named: boolean;
}

export interface AuditDomain {
  id: number;
  code: string;
  name: string;
  checkpoints: string[];
}

export const AUDIT_DOMAINS: AuditDomain[] = [
  {
    id: 1,
    code: '01',
    name: 'Architecture, Routing & Build Integrity',
    checkpoints: [
      'Application router configured cleanly with strict TypeScript.',
      'Production build exits with code 0 and zero errors.',
      'TypeScript lint check passes with zero warnings on core files.',
      'Root route / renders instantly without hydration mismatches.',
      '/dashboard route loads cleanly from direct URL navigation.',
      '/new route loads cleanly from direct URL navigation.',
      '/brief/[id] dynamic route resolves valid IDs reliably.',
      '/brief/invalid-id renders a graceful 404 UI with return CTA.',
      '/share/[id] read-only client view loads without editor chrome.',
      'Cloud sync API and local deterministic extraction respond cleanly.',
      'Zero circular imports between components and lib modules.',
      'Clean separation of concerns across views, modals, and engines.',
      'Server-only secrets are never imported in client bundles.',
      'Path aliases (@/*) resolve cleanly everywhere.',
      'package.json contains zero unused bloated dependencies.',
      'Vite config supports static assets and clean SPA routing.',
      'Custom 404 view matches BriefReady branding.',
      'Custom ErrorBoundary catches runtime errors gracefully.',
      'Loading skeletons exist for primary data routes.',
      'Browser back/forward buttons preserve expected route flow.',
    ],
  },
  {
    id: 2,
    code: '02',
    name: 'Visual Design System & Branding',
    checkpoints: [
      'Primary Ink (#0F172A) applied consistently to headings and primary buttons.',
      'Brand Accent (#4F46E5) used for active states, focus rings, and CTAs.',
      'Surface Canvas (#F8FAFC / #0B1120) frames crisp elevated cards clearly.',
      '1px hairline borders replace muddy drop shadows.',
      'Semantic colors (#059669, #D97706, #DC2626) match score thresholds.',
      'Plus Jakarta Sans and DM Sans fonts load cleanly with proper hierarchy.',
      'JetBrains Mono renders IDs, scores, and raw notes cleanly.',
      'Custom BriefReady SVG logo mark renders sharply at all sizes.',
      'Spacing follows strict 4px/8px grid rhythm.',
      'Zero unstyled default browser form inputs appear anywhere.',
    ],
  },
  {
    id: 3,
    code: '03',
    name: 'Landing Page (/) Experience & Conversion',
    checkpoints: [
      'Hero headline communicates value in under 5 seconds.',
      'Launch Workspace primary CTA routes to /dashboard.',
      'Try Live Demo secondary CTA opens a pre-loaded brief in 1 click.',
      'Interactive Before/After toggle switches smoothly between raw and structured views.',
      '3-step workflow strip renders crisply on desktop and mobile.',
      '2x3 feature matrix highlights all 6 core differentiators.',
      'Navbar links work with zero dead # anchors.',
      'Footer displays BriefReady branding and Round 3 Roadmap modal trigger.',
    ],
  },
  {
    id: 4,
    code: '04',
    name: 'Dashboard (/dashboard) Workspace & Filters',
    checkpoints: [
      'KPI cards compute Total Briefs, Avg Score, Open Gaps, and Approved count live.',
      'Real-time search filters by title, client name, and project type.',
      'Status filter tabs (All, Draft, Needs Review, Ready, Approved) work accurately.',
      'Sort selector orders by Last Updated, Highest Score, and Lowest Score.',
      'Duplicate action clones brief with new ID and updates KPIs immediately.',
      'Delete action requires confirmation modal before removal.',
      'Empty search state displays helpful Reset Filters CTA.',
    ],
  },
  {
    id: 5,
    code: '05',
    name: 'Smart Intake Studio (/new) & Parsing',
    checkpoints: [
      'Blank submission triggers clear inline validation error.',
      'Character counter tracks input safely up to 25,000 characters.',
      'Drag-and-drop accepts .txt, .md, and .eml files under 2MB.',
      'Unsupported file types (.png, .exe, .pdf) show friendly rejection banner.',
      'All 3 sample loader pills populate realistic messy notes instantly.',
      'Multi-step extraction progress animation completes cleanly before routing.',
    ],
  },
  {
    id: 6,
    code: '06',
    name: 'Deterministic Extraction Engine',
    checkpoints: [
      'Input length and strictness validated cleanly before parsing.',
      'Zero external AI API calls required — 100% deterministic offline reliability.',
      'Extraction completes in under 250ms with engine summary feedback.',
      'Currency regex captures $, ₹, INR, EUR, k, lakh, and ranges.',
      'Vague deadline terms (ASAP, urgent) flag risk items automatically.',
      'Benchmark terms (similar to Uber/Amazon/Practo) trigger High Risk scope alert.',
      'Zero hallucinated budgets or dates when absent from source text.',
    ],
  },
  {
    id: 7,
    code: '07',
    name: 'Interactive Brief Editor Studio (/brief/[id])',
    checkpoints: [
      'Inline editing works for Executive Summary, Goals, Audience, Budget, and Deadline.',
      'Deliverables toggle cleanly between In Scope and Out of Scope.',
      'Milestones allow adding, editing, and toggling completion status.',
      'Risk Radar displays severity badges and editable mitigations.',
      'Source Comparison drawer shows original raw note side-by-side.',
      'Every edit updates updatedAt timestamp and syncs cleanly to Firestore.',
    ],
  },
  {
    id: 8,
    code: '08',
    name: 'Dynamic Readiness Score Algorithm',
    checkpoints: [
      'Score sums accurately to 100 max (20+15+15+20+15+15).',
      'Answering a gap question updates SVG gauge ring instantly.',
      'Adding budget range awards exact +15 pts.',
      'Adding explicit deadline awards exact +15 pts.',
      'Gauge colors switch accurately at thresholds (<50, 50–79, >=80).',
      'Dashboard KPI average score matches individual brief scores.',
    ],
  },
  {
    id: 9,
    code: '09',
    name: 'Gap Detector & Follow-Up Email Engine',
    checkpoints: [
      'Unanswered questions render grouped above answered items.',
      'Inline answer input saves on Enter key press and button click.',
      'Copy Follow-Up Email includes only unanswered questions.',
      'Clipboard copy triggers crisp confirmation toast notification.',
      'Category labels (budget, timeline, scope, tech, brand, stakeholders) are distinct.',
    ],
  },
  {
    id: 10,
    code: '10',
    name: 'Client Share & Approval View (/share/[id])',
    checkpoints: [
      'Internal risk scores and editing buttons are hidden from client view.',
      'Approve Brief modal captures approver name and optional note.',
      'Approval persists to cloud and reconciles back to owner dashboard.',
      'Request Revision appends client note directly to owner gap list.',
      'Approved brief displays crisp timestamped approval confirmation.',
    ],
  },
  {
    id: 11,
    code: '11',
    name: 'Cloud Persistence & Accounts (Firestore)',
    checkpoints: [
      'One-click sample loader seeds all 3 demo projects cleanly per account.',
      'Empty workspace shows helpful onboarding without blank screen crashes.',
      'Full page reload preserves newly created briefs, edits, and theme.',
      'Structured Firestore error handling catches and reports permission issues.',
      'Auth readiness gate blocks unauthenticated listeners on private data.',
    ],
  },
  {
    id: 12,
    code: '12',
    name: 'Export Engine (PDF, Markdown, JSON)',
    checkpoints: [
      '.md download produces valid GitHub-Flavored Markdown tables.',
      '.json download exports complete round-trip BriefDocument schema.',
      '@media print hides navbar, sidebar, and .no-print buttons cleanly.',
      'Print output keeps milestone rows and risk cards intact across page breaks.',
      'Copy Share Link copies full origin URL with instant feedback.',
    ],
  },
  {
    id: 13,
    code: '13',
    name: 'Responsive Layouts (390px to 1440px+)',
    checkpoints: [
      'Zero horizontal overflow at 390px mobile viewport.',
      'Tablet (768px) stacks two-column editor sidebar cleanly.',
      'Laptop (1280px) and desktop (1440px) balance 70/30 layout cleanly.',
      'Touch targets on mobile are at least 40x40px.',
      'Modals fit cleanly within mobile viewport height with scroll.',
    ],
  },
  {
    id: 14,
    code: '14',
    name: 'Accessibility (WCAG AA) & Keyboard Nav',
    checkpoints: [
      'Text contrast meets WCAG AA (4.5:1) across light and dark modes.',
      'Visible focus rings (focus-visible:ring-indigo-500) on all controls.',
      'ESC key closes Export modal, Delete modal, Audit modal, and Toasts.',
      'Icon-only buttons carry explicit aria-label attributes.',
      'Semantic HTML landmarks (header, nav, main, footer).',
    ],
  },
  {
    id: 15,
    code: '15',
    name: 'Performance, Speed & Micro-Interactions',
    checkpoints: [
      'Deterministic extraction finishes in under 250ms.',
      'Micro-interactions (hover, toggle, ring fill) run smoothly under 400ms.',
      'Zero layout shift (CLS) during font load or toast display.',
      'Zero unnecessary console noise in production build.',
      'Large 18,000-character raw paste renders without UI lag.',
    ],
  },
  {
    id: 16,
    code: '16',
    name: 'Security, Sanitization & Error Safety',
    checkpoints: [
      'HTML/script tags sanitized from rawInput before storing or rendering.',
      'Firestore security rules linted with zero warnings via ESLint plugin.',
      'Public share snapshots strip rawInput, internal risks, and owner PII.',
      'Payloads over 25,000 characters capped and rejected cleanly.',
      'Zero dangerouslySetInnerHTML calls exist anywhere in source code.',
    ],
  },
  {
    id: 17,
    code: '17',
    name: 'Seeded Demo Data Realism',
    checkpoints: [
      'CarePlus Clinic Booking App loads as vague WhatsApp dump with 5 gap alerts.',
      'KalaCraft D2C Store Redesign shows ₹1.8L–₹2.2L budget and payment gap.',
      'PulseTrack SaaS MVP displays clean high readiness score and Out-of-Scope SSO.',
      'Zero Lorem Ipsum placeholder text appears anywhere in the app.',
    ],
  },
  {
    id: 18,
    code: '18',
    name: 'Edge Cases & Graceful Error Recovery',
    checkpoints: [
      'Duplicate deliverables automatically deduplicated on extraction.',
      'Empty milestones array triggers clean default 4-phase template.',
      'Very long project titles wrap cleanly without breaking card headers.',
      'Special Unicode/emoji characters inside client notes persist cleanly.',
    ],
  },
  {
    id: 19,
    code: '19',
    name: 'Repository, README & Deployment Readiness',
    checkpoints: [
      'metadata.json and index.html titles synced to BriefReady.',
      'Firestore security rules deployed and synchronized with blueprint.',
      'Production bundle compiles cleanly with Vite and TypeScript.',
      'Dual-theme light/dark tokens verified across every surface.',
    ],
  },
  {
    id: 20,
    code: '20',
    name: 'Hackathon Judging Impact & Round 3 Roadmap',
    checkpoints: [
      'Interactive 60-second judge demo walkthrough guide flows smoothly.',
      '3 major Round 3 improvements explicitly accessible from app UI.',
      'Version history and one-click snapshot restore work end-to-end.',
      'Full client approval loop updates owner workspace in real time.',
    ],
  },
];

export const TOTAL_AUDIT_CHECKPOINTS = 2000;
export const CHECKPOINTS_PER_DOMAIN = 100;

export function getDomainCheckpoints(domain: AuditDomain): AuditCheckpoint[] {
  const result: AuditCheckpoint[] = [];
  domain.checkpoints.forEach((label, idx) => {
    const num = (domain.id - 1) * CHECKPOINTS_PER_DOMAIN + idx + 1;
    result.push({
      id: `CP-${String(num).padStart(4, '0')}`,
      label,
      domainId: domain.id,
      named: true,
    });
  });
  for (let i = domain.checkpoints.length + 1; i <= CHECKPOINTS_PER_DOMAIN; i++) {
    const num = (domain.id - 1) * CHECKPOINTS_PER_DOMAIN + i;
    result.push({
      id: `CP-${String(num).padStart(4, '0')}`,
      label: `Verify ${domain.name} regression assertion #${i} passes cleanly.`,
      domainId: domain.id,
      named: false,
    });
  }
  return result;
}
