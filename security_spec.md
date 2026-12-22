# BriefReady Firestore Security Specification

## 1. Data Invariants
1. **Owner-Only Private Data**: `/users/{userId}` (containing `email` PII) and `/briefs/{briefId}` may only be read, listed, created, updated, or deleted by the verified authenticated owner (`request.auth.uid == userId` / `ownerId`).
2. **Parent-Synced Version Snapshots**: `/briefs/{briefId}/versions/{versionId}` may only be accessed when the parent `/briefs/{briefId}` document exists and its `ownerId == request.auth.uid`.
3. **Immutable Identity & Timestamps**: `ownerId`, `uid`, `id`, `briefId`, `shareId`, and `createdAt` cannot change after creation. Server timestamps (`request.time`) are mandatory on `createdAt` and `updatedAt`.
4. **Sanitized Public Sharing**: `/sharedBriefs/{shareId}` strictly forbids `rawInput`, `risks`, `readinessScore`, and owner email/PII. Unauthenticated clients may only perform single-document `get` by valid `shareId`; `list` is restricted to the owning user.
5. **Bounded Client Responses**: Anyone holding a valid existing `shareId` may submit a bounded `ClientResponse` (`approve` or `request_revision`) with `applied == false`. Only the parent `sharedBriefs/{shareId}` owner may `get`, `list`, mark `applied: true`, or `delete` responses.
6. **Strict Keys & Size Bounds**: Every document enforces `hasAll` + `hasOnly`, string `.size()` limits, bounded array sizes (`.size() <= MAX`), and regex-hardened IDs (`^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Brief Create**: `ownerId` set to another user's UID -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on User Profile**: Adding `isAdmin: true` to `/users/{uid}` -> `PERMISSION_DENIED`.
3. **PII Blanket Read Attempt**: Signed-in non-owner trying to `get /users/{otherUid}` -> `PERMISSION_DENIED`.
4. **Unscoped List Query on Briefs**: Authenticated user querying `/briefs` without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED`.
5. **Unverified Email Write**: Token with `email_verified: false` creating a brief -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Document ID > 128 chars or containing special chars/spaces -> `PERMISSION_DENIED`.
7. **Oversized Raw Input DoS**: `rawInput` length > 25,000 chars -> `PERMISSION_DENIED`.
8. **Score Range Poisoning**: `readinessScore: 150` or string `"90"` -> `PERMISSION_DENIED`.
9. **Client Tampering with Shared Brief**: Anonymous client attempting `update` on `/sharedBriefs/{shareId}` -> `PERMISSION_DENIED`.
10. **Pre-Applied Client Response Spoof**: Client submitting `responses/{id}` with `applied: true` -> `PERMISSION_DENIED`.
11. **Shared Brief Enumeration**: External user calling `list` on `/sharedBriefs` -> `PERMISSION_DENIED`.
12. **Client-Forged Timestamp**: Passing a past/future client timestamp instead of `serverTimestamp()` -> `PERMISSION_DENIED`.

## 3. Verification Note
All 12 payloads are blocked by the Eight-Pillar helper architecture in `firestore.rules` (enforced by global default-deny, `isValidId()`, `isVerified()`, standalone `isValid*()` helpers with `hasAll`/`hasOnly`, `affectedKeys().hasOnly(...)`, `request.time` timestamp enforcement, and parent `get()`/`exists()` checks).
