import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { makeId, sanitizeInput } from './extractor';
import { db, handleFirestoreError, OperationType } from './firebase';
import { calculateReadinessScore } from './scoring';
import { buildSeededBriefs } from './sampleData';
import type {
  BriefDocument,
  BriefVersion,
  ClientResponse,
  Deliverable,
  GapQuestion,
  Milestone,
  RiskItem,
  SharedBrief,
  ThemeMode,
  UserProfile,
} from './types';

function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && 'toDate' in (val as Record<string, unknown>)) {
    const fn = (val as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') return fn().toISOString();
  }
  return new Date().toISOString();
}

function clampString(val: string | undefined, max: number): string {
  return (val ?? '').toString().slice(0, max);
}

function sanitizeDeliverables(list: Deliverable[]): Deliverable[] {
  return list.slice(0, 30).map((d) => ({
    id: clampString(d.id || makeId('del'), 128),
    title: clampString(d.title, 160),
    description: clampString(d.description, 400),
    owner: d.owner === 'client' || d.owner === 'shared' ? d.owner : 'agency',
    included: Boolean(d.included),
  }));
}

function sanitizeMilestones(list: Milestone[]): Milestone[] {
  return list.slice(0, 20).map((m) => ({
    id: clampString(m.id || makeId('ms'), 128),
    phase: clampString(m.phase, 120),
    targetWindow: clampString(m.targetWindow, 80),
    output: clampString(m.output, 300),
    completed: Boolean(m.completed),
  }));
}

function sanitizeRisks(list: RiskItem[]): RiskItem[] {
  return list.slice(0, 25).map((r) => ({
    id: clampString(r.id || makeId('rsk'), 128),
    title: clampString(r.title, 180),
    level: r.level === 'high' || r.level === 'low' ? r.level : 'medium',
    mitigation: clampString(r.mitigation, 400),
  }));
}

function sanitizeGaps(list: GapQuestion[]): GapQuestion[] {
  const allowedCats = ['budget', 'timeline', 'scope', 'stakeholders', 'tech', 'brand'];
  return list.slice(0, 30).map((g) => ({
    id: clampString(g.id || makeId('gap'), 128),
    category: allowedCats.includes(g.category) ? g.category : 'scope',
    question: clampString(g.question, 350),
    answered: Boolean(g.answered),
    answer: clampString(g.answer, 500),
  }));
}

function mapBriefDoc(id: string, data: Record<string, unknown>): BriefDocument {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    shareId: String(data.shareId ?? ''),
    title: String(data.title ?? 'Untitled Brief'),
    clientName: String(data.clientName ?? ''),
    projectType: String(data.projectType ?? 'Web Application'),
    status: (data.status as BriefDocument['status']) ?? 'draft',
    readinessScore: typeof data.readinessScore === 'number' ? data.readinessScore : 0,
    strictness: data.strictness === 'strict' ? 'strict' : 'balanced',
    rawInput: String(data.rawInput ?? ''),
    executiveSummary: String(data.executiveSummary ?? ''),
    goals: Array.isArray(data.goals) ? data.goals.map(String) : [],
    targetAudience: String(data.targetAudience ?? ''),
    budgetRange: String(data.budgetRange ?? 'Not specified'),
    deadline: String(data.deadline ?? 'Not specified'),
    deliverables: Array.isArray(data.deliverables) ? (data.deliverables as Deliverable[]) : [],
    outOfScope: Array.isArray(data.outOfScope) ? data.outOfScope.map(String) : [],
    milestones: Array.isArray(data.milestones) ? (data.milestones as Milestone[]) : [],
    risks: Array.isArray(data.risks) ? (data.risks as RiskItem[]) : [],
    gapQuestions: Array.isArray(data.gapQuestions) ? (data.gapQuestions as GapQuestion[]) : [],
    hasApproval: Boolean(data.hasApproval),
    approvalName: String(data.approvalName ?? ''),
    approvalNote: String(data.approvalNote ?? ''),
    approvalAt: String(data.approvalAt ?? ''),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

// ---------------------------------------------------------
// User Profile Operations
// ---------------------------------------------------------
export async function getOrCreateUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
}): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName ?? user.displayName ?? 'Workspace Owner'),
        email: String(data.email ?? user.email ?? ''),
        theme: data.theme === 'dark' ? 'dark' : 'light',
        seededSamples: Boolean(data.seededSamples),
        auditCheckedIds: Array.isArray(data.auditCheckedIds)
          ? data.auditCheckedIds.map(String)
          : [],
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    }

    const storedTheme =
      typeof window !== 'undefined' && localStorage.getItem('briefready_theme') === 'dark'
        ? 'dark'
        : 'light';

    await setDoc(ref, {
      uid: user.uid,
      displayName: clampString(user.displayName ?? 'Workspace Owner', 120),
      email: clampString(user.email ?? '', 254),
      theme: storedTheme,
      seededSamples: false,
      auditCheckedIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const nowIso = new Date().toISOString();
    return {
      uid: user.uid,
      displayName: clampString(user.displayName ?? 'Workspace Owner', 120),
      email: clampString(user.email ?? '', 254),
      theme: storedTheme,
      seededSamples: false,
      auditCheckedIds: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserTheme(uid: string, theme: ThemeMode): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserAuditChecked(
  uid: string,
  auditCheckedIds: string[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      auditCheckedIds: auditCheckedIds.slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------
// Brief Document CRUD
// ---------------------------------------------------------
export async function listUserBriefs(uid: string): Promise<BriefDocument[]> {
  const path = 'briefs';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const briefs = snap.docs.map((d) =>
      mapBriefDoc(d.id, d.data() as Record<string, unknown>)
    );
    briefs.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    return briefs;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getBriefById(briefId: string): Promise<BriefDocument | null> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(briefId)) return null;
  const path = `briefs/${briefId}`;
  try {
    const snap = await getDoc(doc(db, 'briefs', briefId));
    if (!snap.exists()) return null;
    return mapBriefDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    // Missing document or not owned returns null cleanly on direct invalid-ID navigation
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    if (msg.includes('permission') || msg.includes('insufficient')) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createBrief(brief: BriefDocument): Promise<BriefDocument> {
  const id = brief.id && /^[a-zA-Z0-9_-]+$/.test(brief.id) ? brief.id : makeId('brf');
  const path = `briefs/${id}`;
  const score = calculateReadinessScore(brief).score;
  const payload = {
    id,
    ownerId: brief.ownerId,
    shareId: '',
    title: clampString(brief.title || 'Untitled Brief', 160),
    clientName: clampString(brief.clientName, 120),
    projectType: clampString(brief.projectType, 80),
    status: brief.status,
    readinessScore: score,
    strictness: brief.strictness,
    rawInput: sanitizeInput(brief.rawInput),
    executiveSummary: clampString(brief.executiveSummary, 3000),
    goals: brief.goals.slice(0, 20).map((g) => clampString(g, 240)),
    targetAudience: clampString(brief.targetAudience, 1000),
    budgetRange: clampString(brief.budgetRange, 120),
    deadline: clampString(brief.deadline, 120),
    deliverables: sanitizeDeliverables(brief.deliverables),
    outOfScope: brief.outOfScope.slice(0, 25).map((x) => clampString(x, 200)),
    milestones: sanitizeMilestones(brief.milestones),
    risks: sanitizeRisks(brief.risks),
    gapQuestions: sanitizeGaps(brief.gapQuestions),
    hasApproval: Boolean(brief.hasApproval),
    approvalName: clampString(brief.approvalName, 120),
    approvalNote: clampString(brief.approvalNote, 1000),
    approvalAt: clampString(brief.approvalAt, 64),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'briefs', id), payload);
    const saved: BriefDocument = {
      ...brief,
      id,
      shareId: '',
      readinessScore: score,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await saveBriefVersion(saved, 'Initial Extraction');
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBriefContent(brief: BriefDocument): Promise<number> {
  const path = `briefs/${brief.id}`;
  const score = calculateReadinessScore(brief).score;
  try {
    await updateDoc(doc(db, 'briefs', brief.id), {
      title: clampString(brief.title || 'Untitled Brief', 160),
      clientName: clampString(brief.clientName, 120),
      projectType: clampString(brief.projectType, 80),
      status: brief.status,
      readinessScore: score,
      strictness: brief.strictness,
      executiveSummary: clampString(brief.executiveSummary, 3000),
      goals: brief.goals.slice(0, 20).map((g) => clampString(g, 240)),
      targetAudience: clampString(brief.targetAudience, 1000),
      budgetRange: clampString(brief.budgetRange, 120),
      deadline: clampString(brief.deadline, 120),
      deliverables: sanitizeDeliverables(brief.deliverables),
      outOfScope: brief.outOfScope.slice(0, 25).map((x) => clampString(x, 200)),
      milestones: sanitizeMilestones(brief.milestones),
      risks: sanitizeRisks(brief.risks),
      gapQuestions: sanitizeGaps(brief.gapQuestions),
      updatedAt: serverTimestamp(),
    });
    return score;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function duplicateBrief(
  source: BriefDocument,
  ownerId: string
): Promise<BriefDocument> {
  const newId = makeId('brf');
  const clone: BriefDocument = {
    ...source,
    id: newId,
    ownerId,
    shareId: '',
    title: clampString(`${source.title} (Copy)`, 160),
    status: source.status === 'approved' || source.status === 'shared' ? 'ready' : source.status,
    hasApproval: false,
    approvalName: '',
    approvalNote: '',
    approvalAt: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  return createBrief(clone);
}

export async function deleteBrief(brief: BriefDocument): Promise<void> {
  const path = `briefs/${brief.id}`;
  try {
    // Delete versions subcollection docs (bounded)
    const verSnap = await getDocs(
      query(collection(db, 'briefs', brief.id, 'versions'), limit(50))
    );
    const batch = writeBatch(db);
    verSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'briefs', brief.id));
    if (brief.shareId) {
      batch.delete(doc(db, 'sharedBriefs', brief.shareId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleBriefsForUser(uid: string): Promise<BriefDocument[]> {
  const samples = buildSeededBriefs(uid);
  const created: BriefDocument[] = [];
  for (const sample of samples) {
    const uniqueId = `${sample.id}-${uid.slice(0, 6)}`.replace(/[^a-zA-Z0-9_-]/g, '');
    const saved = await createBrief({ ...sample, id: uniqueId, ownerId: uid });
    created.push(saved);
  }
  try {
    await updateDoc(doc(db, 'users', uid), {
      seededSamples: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
  return created;
}

// ---------------------------------------------------------
// Version History Snapshots
// ---------------------------------------------------------
export async function saveBriefVersion(
  brief: BriefDocument,
  label: string
): Promise<BriefVersion> {
  const versionId = makeId('ver');
  const path = `briefs/${brief.id}/versions/${versionId}`;
  const score = calculateReadinessScore(brief).score;
  try {
    await setDoc(doc(db, 'briefs', brief.id, 'versions', versionId), {
      id: versionId,
      briefId: brief.id,
      ownerId: brief.ownerId,
      label: clampString(label, 100),
      readinessScore: score,
      title: clampString(brief.title, 160),
      clientName: clampString(brief.clientName, 120),
      projectType: clampString(brief.projectType, 80),
      status: brief.status,
      executiveSummary: clampString(brief.executiveSummary, 3000),
      goals: brief.goals.slice(0, 20).map((g) => clampString(g, 240)),
      targetAudience: clampString(brief.targetAudience, 1000),
      budgetRange: clampString(brief.budgetRange, 120),
      deadline: clampString(brief.deadline, 120),
      deliverables: sanitizeDeliverables(brief.deliverables),
      outOfScope: brief.outOfScope.slice(0, 25).map((x) => clampString(x, 200)),
      milestones: sanitizeMilestones(brief.milestones),
      risks: sanitizeRisks(brief.risks),
      gapQuestions: sanitizeGaps(brief.gapQuestions),
      createdAt: serverTimestamp(),
    });

    return {
      id: versionId,
      briefId: brief.id,
      ownerId: brief.ownerId,
      label: clampString(label, 100),
      readinessScore: score,
      title: brief.title,
      clientName: brief.clientName,
      projectType: brief.projectType,
      status: brief.status,
      executiveSummary: brief.executiveSummary,
      goals: brief.goals,
      targetAudience: brief.targetAudience,
      budgetRange: brief.budgetRange,
      deadline: brief.deadline,
      deliverables: brief.deliverables,
      outOfScope: brief.outOfScope,
      milestones: brief.milestones,
      risks: brief.risks,
      gapQuestions: brief.gapQuestions,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listBriefVersions(
  briefId: string,
  ownerId: string
): Promise<BriefVersion[]> {
  const path = `briefs/${briefId}/versions`;
  try {
    const q = query(
      collection(db, 'briefs', briefId, 'versions'),
      where('ownerId', '==', ownerId),
      limit(30)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        briefId: String(data.briefId ?? briefId),
        ownerId: String(data.ownerId ?? ownerId),
        label: String(data.label ?? 'Snapshot'),
        readinessScore: typeof data.readinessScore === 'number' ? data.readinessScore : 0,
        title: String(data.title ?? ''),
        clientName: String(data.clientName ?? ''),
        projectType: String(data.projectType ?? ''),
        status: (data.status as BriefDocument['status']) ?? 'draft',
        executiveSummary: String(data.executiveSummary ?? ''),
        goals: Array.isArray(data.goals) ? data.goals.map(String) : [],
        targetAudience: String(data.targetAudience ?? ''),
        budgetRange: String(data.budgetRange ?? 'Not specified'),
        deadline: String(data.deadline ?? 'Not specified'),
        deliverables: Array.isArray(data.deliverables) ? (data.deliverables as Deliverable[]) : [],
        outOfScope: Array.isArray(data.outOfScope) ? data.outOfScope.map(String) : [],
        milestones: Array.isArray(data.milestones) ? (data.milestones as Milestone[]) : [],
        risks: Array.isArray(data.risks) ? (data.risks as RiskItem[]) : [],
        gapQuestions: Array.isArray(data.gapQuestions) ? (data.gapQuestions as GapQuestion[]) : [],
        createdAt: toIsoString(data.createdAt),
      } satisfies BriefVersion;
    });
    items.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function restoreBriefVersion(
  current: BriefDocument,
  version: BriefVersion
): Promise<BriefDocument> {
  // Auto-save backup snapshot before restoring
  await saveBriefVersion(current, 'Auto-backup before restore');

  const restored: BriefDocument = {
    ...current,
    title: version.title,
    clientName: version.clientName,
    projectType: version.projectType,
    status: version.status,
    readinessScore: version.readinessScore,
    executiveSummary: version.executiveSummary,
    goals: version.goals,
    targetAudience: version.targetAudience,
    budgetRange: version.budgetRange,
    deadline: version.deadline,
    deliverables: version.deliverables,
    outOfScope: version.outOfScope,
    milestones: version.milestones,
    risks: version.risks,
    gapQuestions: version.gapQuestions,
    updatedAt: new Date().toISOString(),
  };

  const score = calculateReadinessScore(restored).score;
  restored.readinessScore = score;

  const path = `briefs/${current.id}`;
  try {
    await updateDoc(doc(db, 'briefs', current.id), {
      title: clampString(restored.title, 160),
      clientName: clampString(restored.clientName, 120),
      projectType: clampString(restored.projectType, 80),
      status: restored.status,
      readinessScore: score,
      executiveSummary: clampString(restored.executiveSummary, 3000),
      goals: restored.goals.slice(0, 20).map((g) => clampString(g, 240)),
      targetAudience: clampString(restored.targetAudience, 1000),
      budgetRange: clampString(restored.budgetRange, 120),
      deadline: clampString(restored.deadline, 120),
      deliverables: sanitizeDeliverables(restored.deliverables),
      outOfScope: restored.outOfScope.slice(0, 25).map((x) => clampString(x, 200)),
      milestones: sanitizeMilestones(restored.milestones),
      risks: sanitizeRisks(restored.risks),
      gapQuestions: sanitizeGaps(restored.gapQuestions),
      hasApproval: Boolean(restored.hasApproval),
      approvalName: clampString(restored.approvalName, 120),
      approvalNote: clampString(restored.approvalNote, 1000),
      approvalAt: clampString(restored.approvalAt, 64),
      updatedAt: serverTimestamp(),
    });
    return restored;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------
// Public Client Share Snapshots & Responses
// ---------------------------------------------------------
export async function publishSharedBrief(brief: BriefDocument): Promise<string> {
  const shareId = brief.shareId || makeId('shr');
  const sharedPath = `sharedBriefs/${shareId}`;
  const openQuestions = brief.gapQuestions
    .filter((q) => !q.answered)
    .slice(0, 30)
    .map((q) => ({
      id: clampString(q.id, 128),
      category: q.category,
      question: clampString(q.question, 350),
    }));

  const status: 'shared' | 'approved' = brief.hasApproval ? 'approved' : 'shared';

  try {
    const existingSnap = await getDoc(doc(db, 'sharedBriefs', shareId));
    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'sharedBriefs', shareId), {
        title: clampString(brief.title, 160),
        clientName: clampString(brief.clientName, 120),
        projectType: clampString(brief.projectType, 80),
        status,
        executiveSummary: clampString(brief.executiveSummary, 3000),
        goals: brief.goals.slice(0, 20).map((g) => clampString(g, 240)),
        targetAudience: clampString(brief.targetAudience, 1000),
        budgetRange: clampString(brief.budgetRange, 120),
        deadline: clampString(brief.deadline, 120),
        deliverables: sanitizeDeliverables(brief.deliverables),
        outOfScope: brief.outOfScope.slice(0, 25).map((x) => clampString(x, 200)),
        milestones: sanitizeMilestones(brief.milestones),
        openQuestions,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'sharedBriefs', shareId), {
        shareId,
        briefId: brief.id,
        ownerId: brief.ownerId,
        title: clampString(brief.title, 160),
        clientName: clampString(brief.clientName, 120),
        projectType: clampString(brief.projectType, 80),
        status,
        executiveSummary: clampString(brief.executiveSummary, 3000),
        goals: brief.goals.slice(0, 20).map((g) => clampString(g, 240)),
        targetAudience: clampString(brief.targetAudience, 1000),
        budgetRange: clampString(brief.budgetRange, 120),
        deadline: clampString(brief.deadline, 120),
        deliverables: sanitizeDeliverables(brief.deliverables),
        outOfScope: brief.outOfScope.slice(0, 25).map((x) => clampString(x, 200)),
        milestones: sanitizeMilestones(brief.milestones),
        openQuestions,
        hasApproval: Boolean(brief.hasApproval),
        approvalName: clampString(brief.approvalName, 120),
        approvalNote: clampString(brief.approvalNote, 1000),
        approvalAt: clampString(brief.approvalAt, 64),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await updateDoc(doc(db, 'briefs', brief.id), {
      shareId,
      status: brief.hasApproval ? 'approved' : 'shared',
      updatedAt: serverTimestamp(),
    });

    return shareId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, sharedPath);
  }
}

export async function getSharedBriefById(shareId: string): Promise<SharedBrief | null> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(shareId)) return null;
  const path = `sharedBriefs/${shareId}`;
  try {
    const snap = await getDoc(doc(db, 'sharedBriefs', shareId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      shareId: String(data.shareId ?? shareId),
      briefId: String(data.briefId ?? ''),
      ownerId: String(data.ownerId ?? ''),
      title: String(data.title ?? 'Project Brief'),
      clientName: String(data.clientName ?? ''),
      projectType: String(data.projectType ?? ''),
      status: data.status === 'approved' ? 'approved' : 'shared',
      executiveSummary: String(data.executiveSummary ?? ''),
      goals: Array.isArray(data.goals) ? data.goals.map(String) : [],
      targetAudience: String(data.targetAudience ?? ''),
      budgetRange: String(data.budgetRange ?? 'Not specified'),
      deadline: String(data.deadline ?? 'Not specified'),
      deliverables: Array.isArray(data.deliverables) ? (data.deliverables as Deliverable[]) : [],
      outOfScope: Array.isArray(data.outOfScope) ? data.outOfScope.map(String) : [],
      milestones: Array.isArray(data.milestones) ? (data.milestones as Milestone[]) : [],
      openQuestions: Array.isArray(data.openQuestions)
        ? (data.openQuestions as SharedBrief['openQuestions'])
        : [],
      hasApproval: Boolean(data.hasApproval),
      approvalName: String(data.approvalName ?? ''),
      approvalNote: String(data.approvalNote ?? ''),
      approvalAt: String(data.approvalAt ?? ''),
      createdAt: toIsoString(data.createdAt),
      updatedAt: toIsoString(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitClientResponse(
  shareId: string,
  input: {
    type: 'approve' | 'request_revision';
    authorName: string;
    note: string;
  }
): Promise<ClientResponse> {
  const id = makeId('rsp');
  const path = `sharedBriefs/${shareId}/responses/${id}`;
  try {
    await setDoc(doc(db, 'sharedBriefs', shareId, 'responses', id), {
      id,
      shareId,
      type: input.type,
      authorName: clampString(sanitizeInput(input.authorName), 120),
      note: clampString(sanitizeInput(input.note), 1000),
      applied: false,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      shareId,
      type: input.type,
      authorName: input.authorName,
      note: input.note,
      applied: false,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reconcileClientResponses(brief: BriefDocument): Promise<{
  updatedBrief: BriefDocument;
  appliedCount: number;
}> {
  if (!brief.shareId) return { updatedBrief: brief, appliedCount: 0 };
  const path = `sharedBriefs/${brief.shareId}/responses`;
  try {
    const snap = await getDocs(
      query(collection(db, 'sharedBriefs', brief.shareId, 'responses'), limit(25))
    );
    const pending = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          ref: d.ref,
          id: d.id,
          type: data.type as 'approve' | 'request_revision',
          authorName: String(data.authorName ?? 'Client'),
          note: String(data.note ?? ''),
          applied: Boolean(data.applied),
          createdAt: toIsoString(data.createdAt),
        };
      })
      .filter((r) => !r.applied);

    if (pending.length === 0) return { updatedBrief: brief, appliedCount: 0 };

    const next: BriefDocument = {
      ...brief,
      gapQuestions: [...brief.gapQuestions],
    };

    pending.sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    for (const r of pending) {
      if (r.type === 'approve') {
        next.status = 'approved';
        next.hasApproval = true;
        next.approvalName = r.authorName;
        next.approvalNote = r.note;
        next.approvalAt = r.createdAt;
      } else {
        if (next.gapQuestions.length < 30) {
          next.gapQuestions.unshift({
            id: makeId('rev'),
            category: 'scope',
            question: `Client revision (${r.authorName}): ${r.note || 'Please clarify requested updates.'}`,
            answered: false,
            answer: '',
          });
        }
        if (next.status !== 'approved') {
          next.status = 'needs_review';
        }
      }
    }

    const score = calculateReadinessScore(next).score;
    next.readinessScore = score;
    next.updatedAt = new Date().toISOString();

    await updateDoc(doc(db, 'briefs', brief.id), {
      status: next.status,
      hasApproval: Boolean(next.hasApproval),
      approvalName: clampString(next.approvalName, 120),
      approvalNote: clampString(next.approvalNote, 1000),
      approvalAt: clampString(next.approvalAt, 64),
      gapQuestions: sanitizeGaps(next.gapQuestions),
      readinessScore: score,
      updatedAt: serverTimestamp(),
    });

    if (next.hasApproval) {
      await updateDoc(doc(db, 'sharedBriefs', brief.shareId), {
        status: 'approved',
        hasApproval: true,
        approvalName: clampString(next.approvalName, 120),
        approvalNote: clampString(next.approvalNote, 1000),
        approvalAt: clampString(next.approvalAt, 64),
        updatedAt: serverTimestamp(),
      });
    }

    const batch = writeBatch(db);
    pending.forEach((r) => batch.update(r.ref, { applied: true }));
    await batch.commit();

    return { updatedBrief: next, appliedCount: pending.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
