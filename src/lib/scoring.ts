import type { BriefDocument, ScoreBreakdownItem, ScoreResult } from './types';

function isMissingValue(value: string): boolean {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return true;
  return (
    trimmed === 'not specified' ||
    trimmed.startsWith('not specified') ||
    trimmed === 'tbd' ||
    trimmed === 'pending' ||
    trimmed === 'flexible' ||
    trimmed === 'unknown'
  );
}

function isVagueTimeline(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    lower.includes('asap') ||
    lower.includes('urgent') ||
    lower.includes('soon') ||
    lower.includes('vague') ||
    lower.includes('tomorrow') ||
    lower.includes('rush')
  );
}

export function calculateReadinessScore(
  brief: Pick<
    BriefDocument,
    | 'executiveSummary'
    | 'goals'
    | 'budgetRange'
    | 'deadline'
    | 'deliverables'
    | 'outOfScope'
    | 'milestones'
    | 'gapQuestions'
  >
): ScoreResult {
  const breakdown: ScoreBreakdownItem[] = [];

  // 1. Summary & Goals (20 pts)
  const hasSummary = brief.executiveSummary.trim().length >= 40;
  const distinctGoals = new Set(
    brief.goals.map((g) => g.trim().toLowerCase()).filter(Boolean)
  ).size;
  let summaryEarned = 0;
  if (hasSummary && distinctGoals >= 3) {
    summaryEarned = 20;
  } else {
    if (hasSummary) summaryEarned += 10;
    summaryEarned += Math.min(10, Math.round(distinctGoals * 3.34));
  }
  breakdown.push({
    key: 'summary',
    label: 'Summary & Goals',
    earned: Math.min(20, summaryEarned),
    max: 20,
    detail: hasSummary
      ? `${distinctGoals} of 3+ goals defined`
      : 'Summary needs 40+ characters',
    met: summaryEarned === 20,
  });

  // 2. Budget Clarity (15 pts)
  const budgetDefined = !isMissingValue(brief.budgetRange);
  const budgetEarned = budgetDefined ? 15 : 0;
  breakdown.push({
    key: 'budget',
    label: 'Budget Clarity',
    earned: budgetEarned,
    max: 15,
    detail: budgetDefined ? brief.budgetRange : 'Budget range not specified',
    met: budgetEarned === 15,
  });

  // 3. Timeline / Deadline (15 pts)
  const deadlineRaw = brief.deadline.trim();
  const hasDeadline = deadlineRaw.length > 0 && !deadlineRaw.toLowerCase().startsWith('not specified');
  const vague = isVagueTimeline(deadlineRaw);
  let timelineEarned = 0;
  let timelineDetail = 'Deadline not specified';
  if (hasDeadline && !vague) {
    timelineEarned = 15;
    timelineDetail = deadlineRaw;
  } else if (vague) {
    timelineEarned = 5;
    timelineDetail = 'Vague window flagged';
  }
  breakdown.push({
    key: 'timeline',
    label: 'Timeline & Deadline',
    earned: timelineEarned,
    max: 15,
    detail: timelineDetail,
    met: timelineEarned === 15,
  });

  // 4. Scope Boundaries (20 pts)
  const includedCount = brief.deliverables.filter((d) => d.included).length;
  const outCount =
    brief.outOfScope.filter((x) => x.trim().length > 0).length +
    brief.deliverables.filter((d) => !d.included).length;
  let scopeEarned = 0;
  if (includedCount >= 3 && outCount >= 1) {
    scopeEarned = 20;
  } else {
    scopeEarned += Math.min(12, includedCount * 4);
    if (outCount >= 1) scopeEarned += 8;
  }
  breakdown.push({
    key: 'scope',
    label: 'Scope Boundaries',
    earned: Math.min(20, scopeEarned),
    max: 20,
    detail: `${includedCount} in-scope · ${outCount} excluded`,
    met: scopeEarned === 20,
  });

  // 5. Milestone Plan (15 pts)
  const validMilestones = brief.milestones.filter(
    (m) => m.phase.trim() && m.targetWindow.trim() && m.output.trim()
  ).length;
  const milestoneEarned = Math.min(15, validMilestones * 5);
  breakdown.push({
    key: 'milestones',
    label: 'Milestone Plan',
    earned: milestoneEarned,
    max: 15,
    detail: `${validMilestones} of 3+ phases complete`,
    met: milestoneEarned === 15,
  });

  // 6. Gap Resolution (15 pts)
  const totalGaps = brief.gapQuestions.length;
  const answeredGaps = brief.gapQuestions.filter((q) => q.answered).length;
  const gapEarned =
    totalGaps === 0 ? 15 : Math.round((answeredGaps / totalGaps) * 15);
  breakdown.push({
    key: 'gaps',
    label: 'Gap Resolution',
    earned: gapEarned,
    max: 15,
    detail:
      totalGaps === 0
        ? 'No open client gaps'
        : `${answeredGaps} of ${totalGaps} gaps resolved`,
    met: gapEarned === 15,
  });

  const totalScore = Math.max(
    0,
    Math.min(
      100,
      breakdown.reduce((sum, item) => sum + item.earned, 0)
    )
  );

  return { score: totalScore, breakdown };
}

export function getScoreTone(score: number): {
  label: string;
  stroke: string;
  textClass: string;
  dotClass: string;
} {
  if (score >= 80) {
    return {
      label: 'Ready to Lock',
      stroke: '#059669',
      textClass: 'text-emerald-700 dark:text-emerald-400',
      dotClass: 'bg-emerald-600',
    };
  }
  if (score >= 50) {
    return {
      label: 'Needs Review',
      stroke: '#D97706',
      textClass: 'text-amber-700 dark:text-amber-400',
      dotClass: 'bg-amber-600',
    };
  }
  return {
    label: 'High Gap Risk',
    stroke: '#DC2626',
    textClass: 'text-red-700 dark:text-red-400',
    dotClass: 'bg-red-600',
  };
}

export function deriveStatusFromScore(
  currentStatus: BriefDocument['status'],
  score: number,
  openGaps: number
): BriefDocument['status'] {
  if (currentStatus === 'approved' || currentStatus === 'shared') {
    return currentStatus;
  }
  if (score >= 80 && openGaps === 0) return 'ready';
  if (score >= 50) return 'needs_review';
  return 'draft';
}
