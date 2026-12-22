# BriefReady

**Turn messy client notes into scope-locked briefs in 60 seconds.**

BriefReady converts unstructured WhatsApp dumps, discovery emails, and call notes into clean, risk-checked, client-ready Project Briefs—complete with dynamic readiness scoring, scope boundaries, milestone plans, gap questions, version snapshots, and one-click client approval links.

## Core Features

- **Smart Intake Studio (`/new`)**: Paste raw messages up to 25,000 characters or drag-and-drop `.txt`, `.md`, and `.eml` files with 3 realistic one-click sample loaders (`CarePlus Clinic Booking App`, `KalaCraft D2C Store Redesign`, `PulseTrack SaaS MVP`).
- **Local Deterministic Parser**: Runs 100% client-side with zero external AI calls—extracting budgets, deadlines, goals, deliverables, ownership, out-of-scope traps, risks, and gap questions in under 250ms.
- **Interactive Brief Editor (`/brief/:id`)**: Edit sections inline, toggle deliverables between In Scope and Out of Scope, compare against the original raw note, and track live readiness scores (0–100 across 6 weighted dimensions).
- **Gap Detector & Follow-Up Email**: Answer missing questions inline to boost your readiness score live, or copy a polite follow-up email listing only unanswered items.
- **Version History & Restore**: Create named snapshots and restore earlier versions with automatic pre-restore backups.
- **Read-Only Client Portal (`/share/:id`)**: Publish a sanitized client-facing view stripped of internal risks, raw notes, and owner scores. Clients can approve the brief or submit revision notes directly back to your workspace.
- **Export Suite**: Clean `@media print` PDF export, GitHub-Flavored Markdown (`.md`), full JSON (`.json`), and shareable client URLs.
- **Cloud Sync & Light/Dark Themes**: Backed by Firebase Authentication (Google Sign-In) and Cloud Firestore with full dual-theme light/dark support.
- **Bonus Tools**: Interactive 60-second demo walkthrough guide, searchable 20-domain / 2,000-checkpoint audit checklist viewer, and Round 3 roadmap modal.

## Architecture Flow

```text
Raw Client Notes / File Upload
            │
            ▼
Local Deterministic Extractor (src/lib/extractor.ts)
            │
            ▼
Dynamic Readiness Engine (src/lib/scoring.ts)
            │
            ▼
Cloud Firestore + Google Auth (src/lib/firestoreService.ts)
      ├──► Interactive Brief Studio (/brief/:id) + Version History
      ├──► Export Suite (PDF / Markdown / JSON)
      └──► Sanitized Client Approval Portal (/share/:id)
```

## Quick Start

```bash
npm install
npm run build
```

Firestore rules are defined in `firestore.rules` and schema metadata in `firebase-blueprint.json`. Review and tailor security rules to your production policy before opening the app broadly.

## Round 3 Roadmap

1. **Live Audio & Call Transcript Ingestion**: Direct Zoom/Meet upload with speaker diarization distinguishing client requests from agency promises.
2. **Real-Time Collaborative Approval & Diff Tracking**: Multi-user editing with line-by-line scope diffs and immutable signed snapshots.
3. **Direct PM Tool & Invoice Sync**: One-click export of approved deliverables and milestones into Linear, Notion, Jira, or invoice schedules.
