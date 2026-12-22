import { calculateReadinessScore } from './scoring';
import type {
  BriefDocument,
  Deliverable,
  DeliverableOwner,
  ExtractionStrictness,
  GapQuestion,
  Milestone,
  RiskItem,
} from './types';

export const MAX_RAW_INPUT_LENGTH = 25000;
export const MIN_RAW_INPUT_LENGTH = 15;

export function makeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36);
  return `${prefix}-${stamp}-${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function sanitizeInput(raw: string): string {
  // Strip HTML/script tags and normalize excessive whitespace safely
  return raw
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
    .slice(0, MAX_RAW_INPUT_LENGTH);
}

function capitalizeSentence(text: string): string {
  const cleaned = text
    .replace(/^[-*•\d.)\s]+/, '')
    .replace(/\s+/g, ' ')
    .replace(/[!]+$/g, '')
    .trim();
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function shortenTitle(sentence: string, maxLen = 60): string {
  const cleaned = capitalizeSentence(sentence).replace(/[.]+$/, '');
  if (cleaned.length <= maxLen) return cleaned;
  const words = cleaned.split(' ');
  let out = '';
  for (const w of words) {
    if ((out + ' ' + w).trim().length > maxLen - 1) break;
    out = (out + ' ' + w).trim();
  }
  return out || cleaned.slice(0, maxLen - 1);
}

function inferProjectType(text: string): string {
  const lower = text.toLowerCase();
  if (/\b(redesign|shopify|d2c|store|e-?commerce|catalog|cart|checkout)\b/.test(lower)) {
    return 'Store Redesign';
  }
  if (/\b(saas|mvp|dashboard|oauth|retainer|b2b|web app|portal)\b/.test(lower)) {
    return 'SaaS MVP';
  }
  if (/\b(booking|appointment|clinic|patient|mobile app|ios|android|flutter)\b/.test(lower)) {
    return 'Mobile MVP';
  }
  if (/\b(brand|logo|identity|guidelines|visual system)\b/.test(lower)) {
    return 'Brand Redesign';
  }
  return 'Web Application';
}

function inferTitleAndClient(
  text: string,
  meta: { clientName?: string; projectTitle?: string },
  projectType: string
): { title: string; clientName: string } {
  const explicitClient = meta.clientName?.trim();
  const explicitTitle = meta.projectTitle?.trim();

  let detectedClient = explicitClient || '';
  if (!detectedClient) {
    const match = text.match(
      /\b(?:for|from|at)\s+(?:our\s+)?([A-Z][A-Za-z0-9]+(?:\s+[A-Z][A-Za-z0-9]+)?)/
    );
    if (match && !['Phase', 'Day', 'Week', 'Monday', 'Tuesday', 'January'].includes(match[1])) {
      detectedClient = match[1].trim();
    } else if (/dental clinic/i.test(text)) {
      detectedClient = 'Dental Clinic Client';
    } else if (/ceramics store/i.test(text)) {
      detectedClient = 'Ceramics D2C Studio';
    } else if (/small agencies/i.test(text)) {
      detectedClient = 'Agency SaaS Client';
    } else {
      detectedClient = 'New Client Account';
    }
  }

  let detectedTitle = explicitTitle || '';
  if (!detectedTitle) {
    if (/ceramics store/i.test(text) || /redesign/i.test(text)) {
      detectedTitle = `${detectedClient} ${projectType}`.slice(0, 140);
    } else if (/dental clinic|book appointments/i.test(text)) {
      detectedTitle = `${detectedClient} Booking App`.slice(0, 140);
    } else if (/mvp/i.test(text)) {
      detectedTitle = `${detectedClient} MVP Scope`.slice(0, 140);
    } else {
      detectedTitle = `${detectedClient} Project Brief`.slice(0, 140);
    }
  }

  return {
    title: detectedTitle.slice(0, 160),
    clientName: detectedClient.slice(0, 120),
  };
}

function detectBudget(text: string): { budgetRange: string; missing: boolean } {
  const budgetRegex =
    /(?:₹|Rs\.?\s*|INR\s*|\$|USD\s*|EUR\s*|€)\s?\d[\d,.]*\s?(?:k|K|lakh|lakhs|cr|crore|m|M|L)?(?:\s?[-–to]+\s?(?:₹|Rs\.?\s*|INR\s*|\$|USD\s*|EUR\s*|€)?\s?\d[\d,.]*\s?(?:k|K|lakh|lakhs|cr|crore|m|M|L)?)?/g;
  const matches = text.match(budgetRegex);
  if (matches && matches.length > 0) {
    const cleaned = matches[0].replace(/\s+/g, ' ').trim();
    return { budgetRange: cleaned.slice(0, 120), missing: false };
  }
  return { budgetRange: 'Not specified', missing: true };
}

function detectDeadline(text: string): {
  deadline: string;
  missing: boolean;
  vague: boolean;
} {
  const lower = text.toLowerCase();
  const explicitPatterns = [
    /\b(?:timeline|target launch|launch is|launch in|deadline)[:\s]+([^.!?\n]{3,42})/i,
    /\b(?:around|within|in)\s+(\d+\s+(?:weeks?|days?|months?))\b/i,
    /\b(\d+\s+(?:weeks?|days?|months?)\s+hard stop[^.!?\n]{0,24})/i,
    /\bby\s+(?:end of\s+)?((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{4})?)/i,
    /\b(Q[1-4]\s*(?:202\d)?(?:\s*\(around\s*\d+\s*weeks?\))?)\b/i,
    /\b(next month|end of week)\b/i,
  ];

  for (const pattern of explicitPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const value = match[1].replace(/[.,]+$/, '').trim();
      const hasVagueWord = /\b(asap|urgent|soon|tomorrow|rush)\b/i.test(value);
      return {
        deadline: hasVagueWord ? `Not specified (flagged: ${value})` : value.slice(0, 120),
        missing: false,
        vague: hasVagueWord,
      };
    }
  }

  if (/\b(asap|urgent|soon|tomorrow|rush)\b/.test(lower)) {
    return {
      deadline: 'Not specified (flagged as urgent/vague)',
      missing: true,
      vague: true,
    };
  }

  return { deadline: 'Not specified', missing: true, vague: false };
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?\n])\s+|\n+|;\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 8);
}

function buildDefaultMilestones(projectType: string, deadline: string): Milestone[] {
  const hasFiveWeeks = /5\s*weeks?/i.test(deadline);
  const hasSixWeeks = /6\s*weeks?/i.test(deadline);

  if (projectType === 'Store Redesign') {
    return [
      {
        id: makeId('ms'),
        phase: 'Discovery & UX Audit',
        targetWindow: 'Week 1',
        output: 'Sitemap, conversion audit, and signed scope baseline',
        completed: false,
      },
      {
        id: makeId('ms'),
        phase: 'Storefront Design System',
        targetWindow: 'Week 2',
        output: 'Homepage, collection filters, PDP, and mobile cart mockups',
        completed: false,
      },
      {
        id: makeId('ms'),
        phase: 'Theme Build & Integrations',
        targetWindow: hasSixWeeks ? 'Week 3–5' : 'Week 3–4',
        output: 'Staging storefront with checkout, filters, and feed embeds',
        completed: false,
      },
      {
        id: makeId('ms'),
        phase: 'QA, Performance & Launch',
        targetWindow: hasSixWeeks ? 'Week 6' : 'Week 5',
        output: 'Mobile speed tuning, payment test pass, and live cutover',
        completed: false,
      },
    ];
  }

  if (projectType === 'SaaS MVP') {
    return [
      {
        id: makeId('ms'),
        phase: 'Discovery & Scope Sign-Off',
        targetWindow: 'Week 1',
        output: 'Data model, user flows, and locked v1 feature boundary',
        completed: false,
      },
      {
        id: makeId('ms'),
        phase: 'Wireframes & Core UI',
        targetWindow: 'Week 2',
        output: 'Clickable dashboard flows and reusable component kit',
        completed: false,
      },
      {
        id: makeId('ms'),
        phase: 'Core Build & Integration',
        targetWindow: hasFiveWeeks ? 'Week 3–4' : 'Week 3–4',
        output: 'Auth, core workflows, exports, and summary views',
        completed: false,
      },
      {
        id: makeId('ms'),
        phase: 'QA Testing & Launch',
        targetWindow: hasFiveWeeks ? 'Week 5' : 'Week 5',
        output: 'Bug triage, seed data check, handoff docs, and demo deploy',
        completed: false,
      },
    ];
  }

  return [
    {
      id: makeId('ms'),
      phase: 'Discovery & Scope Sign-Off',
      targetWindow: 'Week 1',
      output: 'Confirmed requirements, risk alignment, and signed brief',
      completed: false,
    },
    {
      id: makeId('ms'),
      phase: 'Wireframes & Visual Architecture',
      targetWindow: 'Week 2',
      output: 'Interactive screen flows and design approval',
      completed: false,
    },
    {
      id: makeId('ms'),
      phase: 'Core Build & Integration',
      targetWindow: 'Week 3–4',
      output: 'Functional staging build with core user journeys',
      completed: false,
    },
    {
      id: makeId('ms'),
      phase: 'QA Testing, Handoff & Launch',
      targetWindow: 'Week 5',
      output: 'Cross-device testing, documentation, and production release',
      completed: false,
    },
  ];
}

export interface DeterministicExtractionResult {
  brief: BriefDocument;
  processingTimeMs: number;
  warnings: string[];
}

export function runDeterministicExtraction(
  rawInputRaw: string,
  meta: {
    ownerId: string;
    clientName?: string;
    projectTitle?: string;
    strictness?: ExtractionStrictness;
  }
): DeterministicExtractionResult {
  const start = performance.now();
  const warnings: string[] = [];
  const rawInput = sanitizeInput(rawInputRaw);
  const strictness: ExtractionStrictness = meta.strictness ?? 'balanced';
  const lower = rawInput.toLowerCase();

  const projectType = inferProjectType(rawInput);
  const { title, clientName } = inferTitleAndClient(rawInput, meta, projectType);
  const budget = detectBudget(rawInput);
  const timeline = detectDeadline(rawInput);

  const sentences = splitSentences(rawInput);
  const actionVerbRegex =
    /\b(build|create|design|redesign|develop|integrate|migrate|launch|optimize|automate|add|need|want|include|must include|track|book|see|export|provide)\b/i;
  const outOfScopeSentenceRegex =
    /\b(out of scope|phase 2|can wait|later|exclude|not included|v2)\b/i;
  const clientOwnedRegex =
    /\b(client will provide|we'll send|we will send|provided by|our team handles|founder on day)\b/i;

  const goals: string[] = [];
  const deliverables: Deliverable[] = [];
  const outOfScope: string[] = [];
  const seenKeys = new Set<string>();

  for (const sentence of sentences) {
    const norm = sentence.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 48);
    if (!norm || seenKeys.has(norm)) continue;

    if (outOfScopeSentenceRegex.test(sentence)) {
      seenKeys.add(norm);
      const cleaned = capitalizeSentence(sentence).replace(/^(explicitly\s+)?out of scope(\s+for\s+v1)?[:\s-]*/i, '');
      const parts = cleaned.split(/,\s*/).map((p) => p.replace(/^and\s+/i, '').trim()).filter(Boolean);
      if (parts.length > 1 && parts.length <= 6) {
        parts.forEach((p) => {
          const item = capitalizeSentence(p).slice(0, 140);
          if (item && !outOfScope.includes(item)) outOfScope.push(item);
        });
      } else if (cleaned) {
        outOfScope.push(capitalizeSentence(cleaned).slice(0, 140));
      }
      continue;
    }

    if (actionVerbRegex.test(sentence)) {
      seenKeys.add(norm);
      const owner: DeliverableOwner = clientOwnedRegex.test(sentence)
        ? 'client'
        : 'agency';

      // Extract comma-separated feature list if sentence uses "Must include:" or "Need "
      const listMatch = sentence.match(
        /(?:must include|need|including|should be able to)[:\s]+(.+)/i
      );
      if (listMatch && listMatch[1].includes(',')) {
        const rawItems = listMatch[1]
          .split(/,\s*(?:and\s+)?|\s+and\s+/i)
          .map((item) => item.replace(/[.!]+$/, '').trim())
          .filter((item) => item.length >= 4 && item.length <= 90);
        if (rawItems.length >= 2) {
          if (goals.length < 3) {
            goals.push(capitalizeSentence(sentence).slice(0, 160));
          }
          for (const item of rawItems) {
            const itemNorm = item.toLowerCase().replace(/[^a-z0-9]/g, '');
            if (!seenKeys.has(itemNorm) && deliverables.length < 18) {
              seenKeys.add(itemNorm);
              deliverables.push({
                id: makeId('del'),
                title: capitalizeSentence(item).slice(0, 80),
                description: `Extracted from intake requirement: "${capitalizeSentence(item)}"`,
                owner,
                included: true,
              });
            }
          }
          continue;
        }
      }

      if (goals.length < 3) {
        goals.push(capitalizeSentence(sentence).slice(0, 180));
      } else if (deliverables.length < 18) {
        deliverables.push({
          id: makeId('del'),
          title: shortenTitle(sentence, 72),
          description: capitalizeSentence(sentence).slice(0, 200),
          owner,
          included: true,
        });
      }
    }
  }

  // Ensure at least 2 deliverables if raw text was brief
  if (deliverables.length === 0 && goals.length > 0) {
    goals.slice(0, 3).forEach((g) => {
      deliverables.push({
        id: makeId('del'),
        title: shortenTitle(g, 72),
        description: g,
        owner: 'agency',
        included: true,
      });
    });
  }

  // Guardrail out-of-scope additions if not explicitly mentioned
  const guardrailTerms = [
    { match: /\bseo\b/i, label: 'Ongoing SEO optimization & search campaigns' },
    { match: /\bmarketing\b/i, label: 'Paid marketing, ad creative & social campaigns' },
    { match: /\bcopywriting\b/i, label: 'Long-form brand copywriting & blog content' },
  ];
  for (const term of guardrailTerms) {
    if (!term.match.test(rawInput) && strictness === 'strict') {
      if (!outOfScope.includes(term.label) && outOfScope.length < 12) {
        outOfScope.push(term.label);
      }
    }
  }

  // Scope-Creep & Risk Radar Detection
  const risks: RiskItem[] = [];
  if (/\b(unlimited|everything|all features)\b/i.test(lower)) {
    risks.push({
      id: makeId('rsk'),
      title: 'Open-ended scope definition detected',
      level: 'high',
      mitigation: 'Cap revisions and lock an itemized deliverable checklist before kickoff.',
    });
  }
  if (/\b(similar to uber|like amazon|like airbnb|like practo|clean like practo)\b/i.test(lower)) {
    risks.push({
      id: makeId('rsk'),
      title: 'Complex benchmark expectation vs. MVP budget',
      level: 'high',
      mitigation: 'Decompose into a focused v1 core flow and defer marketplace/advanced modules to Phase 2.',
    });
  }
  if (/\b(asap|tomorrow|urgent|rush)\b/i.test(lower)) {
    risks.push({
      id: makeId('rsk'),
      title: 'Compressed timeline without QA buffer',
      level: 'medium',
      mitigation: 'Propose phased release dates with explicit client review SLAs (48-hour feedback window).',
    });
  }
  if (/\b(maybe|possibly|we'll decide later|not sure yet|depending on)\b/i.test(lower)) {
    risks.push({
      id: makeId('rsk'),
      title: 'Unconfirmed mid-build technical or scope choices',
      level: 'medium',
      mitigation: 'Require written decision sign-off during Week 1 Discovery before development sprint starts.',
    });
  }
  if (budget.missing) {
    risks.push({
      id: makeId('rsk'),
      title: 'Missing approved budget ceiling',
      level: 'high',
      mitigation: 'Confirm budget band before issuing a fixed-scope estimate or timeline commitment.',
    });
  }
  if (strictness === 'strict' && risks.length < 2) {
    risks.push({
      id: makeId('rsk'),
      title: 'Unstated change-order & asset dependency risk',
      level: 'low',
      mitigation: 'Attach a change-request rate card and client asset handoff checklist to the signed brief.',
    });
  }

  // Targeted Gap Questions
  const gapQuestions: GapQuestion[] = [];
  if (budget.missing || /\bflexible\b/i.test(lower)) {
    gapQuestions.push({
      id: makeId('gap'),
      category: 'budget',
      question: 'What is your approved budget range or ceiling for this project?',
      answered: false,
      answer: '',
    });
  }
  if (timeline.missing || timeline.vague) {
    gapQuestions.push({
      id: makeId('gap'),
      category: 'timeline',
      question: 'What exact calendar date or target launch window must we plan around?',
      answered: false,
      answer: '',
    });
  }
  if (/not sure yet|razorpay|stripe|payment/i.test(lower)) {
    gapQuestions.push({
      id: makeId('gap'),
      category: 'tech',
      question: 'Which payment gateway should be integrated for v1 launch (e.g., Razorpay vs. Stripe)?',
      answered: false,
      answer: '',
    });
  }
  if (/photography|brand|palette|copy/i.test(lower) && !clientOwnedRegex.test(lower)) {
    gapQuestions.push({
      id: makeId('gap'),
      category: 'brand',
      question: 'Will final brand guidelines, photography, and copy be supplied before Week 2?',
      answered: false,
      answer: '',
    });
  } else if (!/brand|palette|logo/i.test(lower)) {
    gapQuestions.push({
      id: makeId('gap'),
      category: 'brand',
      question: 'Are brand assets (logo, color palette, typography, photography) already finalized?',
      answered: false,
      answer: '',
    });
  }
  if (/\b(maybe|possibly|google maps|whatsapp)\b/i.test(lower)) {
    gapQuestions.push({
      id: makeId('gap'),
      category: 'scope',
      question: 'Should optional integrations (payments, WhatsApp bot, maps) be in v1 or deferred to Phase 2?',
      answered: false,
      answer: '',
    });
  }
  if (strictness === 'strict' || gapQuestions.length < 2) {
    gapQuestions.push({
      id: makeId('gap'),
      category: 'stakeholders',
      question: 'Who is the single final decision-maker authorized to approve milestones and scope?',
      answered: false,
      answer: '',
    });
  }

  // Deduplicate gap questions
  const uniqueGaps: GapQuestion[] = [];
  const gapSeen = new Set<string>();
  for (const g of gapQuestions) {
    if (!gapSeen.has(g.question)) {
      gapSeen.add(g.question);
      uniqueGaps.push(g);
    }
  }

  // Target Audience heuristic
  let targetAudience = 'Not specified — confirm primary user persona during Discovery.';
  if (/patient|dental|clinic/i.test(lower)) {
    targetAudience = 'Local clinic patients booking appointments on mobile devices and front-desk staff.';
  } else if (/small agencies|agency|team capacity/i.test(lower)) {
    targetAudience = 'Small agency owners, project managers, and team contributors tracking retainers.';
  } else if (/ceramics|store|d2c|mobile checkout/i.test(lower)) {
    targetAudience = 'Mobile-first D2C shoppers browsing handmade ceramics and checking out quickly.';
  }

  const executiveSummary = `Structured ${projectType.toLowerCase()} brief for ${clientName}. Extracted ${deliverables.length} core deliverable(s), ${outOfScope.length} boundary item(s), ${risks.length} risk flag(s), and ${uniqueGaps.length} open clarification question(s) using deterministic local heuristics (${strictness === 'strict' ? 'Strict Agency Guardrails' : 'Balanced'} mode).`;

  const milestones = buildDefaultMilestones(projectType, timeline.deadline);
  const nowIso = new Date().toISOString();

  const draftBrief: BriefDocument = {
    id: makeId('brf'),
    ownerId: meta.ownerId,
    shareId: '',
    title,
    clientName,
    projectType,
    status: 'draft',
    readinessScore: 0,
    strictness,
    rawInput,
    createdAt: nowIso,
    updatedAt: nowIso,
    executiveSummary,
    goals: goals.slice(0, 10),
    targetAudience,
    budgetRange: budget.budgetRange,
    deadline: timeline.deadline,
    deliverables: deliverables.slice(0, 20),
    outOfScope: outOfScope.slice(0, 15),
    milestones,
    risks: risks.slice(0, 15),
    gapQuestions: uniqueGaps.slice(0, 15),
    hasApproval: false,
    approvalName: '',
    approvalNote: '',
    approvalAt: '',
  };

  const { score } = calculateReadinessScore(draftBrief);
  draftBrief.readinessScore = score;
  draftBrief.status =
    score >= 80 && uniqueGaps.length === 0
      ? 'ready'
      : score >= 50
      ? 'needs_review'
      : 'draft';

  if (budget.missing) warnings.push('Budget range was not found in the note — added high-priority gap question.');
  if (timeline.missing || timeline.vague) warnings.push('Launch deadline was missing or vague — flagged timeline risk.');

  const elapsed = Math.max(1, Math.round(performance.now() - start));
  return { brief: draftBrief, processingTimeMs: elapsed, warnings };
}
