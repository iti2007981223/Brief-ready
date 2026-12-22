export type BriefStatus = 'draft' | 'needs_review' | 'ready' | 'shared' | 'approved';
export type RiskLevel = 'low' | 'medium' | 'high';
export type ExtractionStrictness = 'balanced' | 'strict';
export type DeliverableOwner = 'agency' | 'client' | 'shared';
export type GapCategory = 'budget' | 'timeline' | 'scope' | 'stakeholders' | 'tech' | 'brand';
export type ThemeMode = 'light' | 'dark';

export interface Deliverable {
  id: string;
  title: string;
  description: string;
  owner: DeliverableOwner;
  included: boolean; // false = explicitly Out of Scope
}

export interface Milestone {
  id: string;
  phase: string;
  targetWindow: string;
  output: string;
  completed: boolean;
}

export interface RiskItem {
  id: string;
  title: string;
  level: RiskLevel;
  mitigation: string;
}

export interface GapQuestion {
  id: string;
  category: GapCategory;
  question: string;
  answered: boolean;
  answer: string;
}

export interface BriefApproval {
  hasApproval: boolean;
  approvalName: string;
  approvalNote: string;
  approvalAt: string;
}

export interface BriefDocument {
  id: string;
  ownerId: string;
  shareId: string; // "" when private
  title: string;
  clientName: string;
  projectType: string;
  status: BriefStatus;
  readinessScore: number;
  strictness: ExtractionStrictness;
  rawInput: string;
  createdAt: string;
  updatedAt: string;
  executiveSummary: string;
  goals: string[];
  targetAudience: string;
  budgetRange: string;
  deadline: string;
  deliverables: Deliverable[];
  outOfScope: string[];
  milestones: Milestone[];
  risks: RiskItem[];
  gapQuestions: GapQuestion[];
  hasApproval: boolean;
  approvalName: string;
  approvalNote: string;
  approvalAt: string;
}

export interface BriefVersion {
  id: string;
  briefId: string;
  ownerId: string;
  label: string;
  readinessScore: number;
  title: string;
  clientName: string;
  projectType: string;
  status: BriefStatus;
  executiveSummary: string;
  goals: string[];
  targetAudience: string;
  budgetRange: string;
  deadline: string;
  deliverables: Deliverable[];
  outOfScope: string[];
  milestones: Milestone[];
  risks: RiskItem[];
  gapQuestions: GapQuestion[];
  createdAt: string;
}

export interface SharedBrief {
  shareId: string;
  briefId: string;
  ownerId: string;
  title: string;
  clientName: string;
  projectType: string;
  status: 'shared' | 'approved';
  executiveSummary: string;
  goals: string[];
  targetAudience: string;
  budgetRange: string;
  deadline: string;
  deliverables: Deliverable[];
  outOfScope: string[];
  milestones: Milestone[];
  openQuestions: Array<{
    id: string;
    category: GapCategory;
    question: string;
  }>;
  hasApproval: boolean;
  approvalName: string;
  approvalNote: string;
  approvalAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientResponse {
  id: string;
  shareId: string;
  type: 'approve' | 'request_revision';
  authorName: string;
  note: string;
  applied: boolean;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  theme: ThemeMode;
  seededSamples: boolean;
  auditCheckedIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ScoreBreakdownItem {
  key: string;
  label: string;
  earned: number;
  max: number;
  detail: string;
  met: boolean;
}

export interface ScoreResult {
  score: number;
  breakdown: ScoreBreakdownItem[];
}

export interface SampleSeedInput {
  key: string;
  label: string;
  clientName: string;
  projectTitle: string;
  projectType: string;
  summaryTag: string;
  rawInput: string;
}
