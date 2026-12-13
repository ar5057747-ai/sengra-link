# Security Specification & Payload-First TDD — Sengra links

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every undefined collection or path is denied by default.
2. **Verified Admin Ownership**: Only an authenticated, email-verified admin (`admins/{uid}` or bootstrapped verified admin `ar5057747@gmail.com`) can create, update, or delete `/profiles/{profileId}` or `/links/{linkId}`.
3. **Immutable Ownership & Creation Timestamps**: `ownerId` and `createdAt` cannot be modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **Public Read Scoping without PII**:
   - `/profiles/sengra` is publicly readable (`get` only; `list` denied). No PII (`email`, `phone`, `address`) is stored in `/profiles`.
   - `/links/{linkId}` `list` queries are strictly constrained to `resource.data.isActive == true || isAdmin()`, preventing hidden links from being scraped by unauthenticated visitors.
5. **URL & Payload Hardening**: Link URLs must match `^(https?://|mailto:|tel:).+$` (blocking `javascript:` XSS payloads), all strings have strict `.size()` bounds, IDs match `^[a-zA-Z0-9_-]+$`, and `hasOnly` blocks shadow/ghost fields.
6. **Privilege Escalation Prevention**: `/admins/{uid}` is read-only from client SDKs (no client can self-promote to admin).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Link Create**: Anonymous client attempts `create` on `/links/yt1` -> `PERMISSION_DENIED`.
2. **Non-Admin Signed-In Write**: Authenticated regular user (`bob@example.com`) attempts `create` or `update` on `/links/yt1` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: User with `email == 'ar5057747@gmail.com'` and `email_verified == false` attempts `update` on `/profiles/sengra` -> `PERMISSION_DENIED`.
4. **Self-Assigned Admin Escalation**: Authenticated non-admin attempts `setDoc` on `/admins/{uid}` with `{ role: 'admin' }` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Admin attempts `create` on `/links/l1` with extra field `isVerified: true` -> `PERMISSION_DENIED`.
6. **XSS JavaScript URL Injection**: Admin attempts `create` on `/links/l1` with `url: 'javascript:alert(1)'` -> `PERMISSION_DENIED`.
7. **OwnerId Spoofing on Create**: Admin attempts `create` on `/links/l1` with `ownerId: 'someone_else'` -> `PERMISSION_DENIED`.
8. **Immutable Field Tampering on Update**: Admin attempts `update` on `/links/l1` modifying `createdAt` or `ownerId` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Admin attempts `create` on `/links/l1` with `createdAt` != `request.time` -> `PERMISSION_DENIED`.
10. **Oversized String / Resource Poisoning**: Admin attempts `update` on `/profiles/sengra` with `bio` > 280 chars or `avatarUrl` > 85000 chars -> `PERMISSION_DENIED`.
11. **Path Variable ID Poisoning**: Client attempts `get` on `/profiles/` with invalid ID containing spaces or > 128 chars -> `PERMISSION_DENIED`.
12. **Hidden Link Scraping via List**: Unauthenticated visitor attempts `list` query on `/links` returning documents where `isActive == false` -> `PERMISSION_DENIED`.
