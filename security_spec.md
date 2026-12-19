# Jenga3D Firestore Security Specification

## 1. Data Invariants
1. **Catalog Integrity**: Every document in `/catalog_boards/{boardId}`, `/catalog_stones/{stoneId}`, and `/catalog_hardware/{hardwareId}` must have an explicit schema-validated `id` matching the document ID, valid `#RRGGBB` hex colors, bounded numeric PBR/pricing values, `isAvailable` boolean, bounded `stockNote`, and `updatedAt == request.time`. Only verified Studio Admins (`isAdmin()`) may create, update, or delete catalog documents.
2. **Public Studio Config vs Admin Security Isolation**: Public white-label branding and rate calibration reside at `/studio_config/public` (world-readable via `get`, writable only by `isAdmin()`). Showroom PIN hash configuration resides separately at `/studio_config/security`, readable and writable **strictly** by `isAdmin()`.
3. **Admin RBAC & Bootstrapped Root Admin**: Only verified-email Google Sign-In users matching the bootstrapped studio owner email (`melbournemtwo@gmail.com`) or possessing a trusted `/admins/{uid}` record pass `isAdmin()`. Users cannot self-assign admin status because `/admins/{uid}` writes require `isAdmin()`.
4. **PII Isolation on Captured Leads**: Customer leads in `/leads/{leadId}` contain PII (`fullName`, `whatsapp`, `estate`). Public visitors may `create` strictly validated leads (`createdAt == request.time`, bounded strings, no extra fields) when unlocking a quote, while `get`, `list`, and `delete` are strictly locked to `isAdmin()`. Lead documents are immutable (`allow update: if false`).
5. **Path Variable & Denial-of-Wallet Protection**: Every document ID path parameter passes `isValidId()` (`^[a-zA-Z0-9_\-]+$`, length 1–128), every string validates `.size()`, and every write evaluates auth and static schema checks before relational `exists()` lookups.

---

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on Board**: `{ ...validBoard, isFeaturedHack: true }` -> Rejected by `data.keys().hasOnly([...])`.
2. **Unverified Admin Email Spoof**: Request with `auth.token.email == 'melbournemtwo@gmail.com'` and `auth.token.email_verified == false` -> Rejected by `request.auth.token.email_verified == true`.
3. **Public Lead Scraping**: Unauthenticated or non-admin user calling `getDocs(collection(db, 'leads'))` -> Rejected by `isAdmin()`.
4. **Showroom PIN Hash Extraction**: Non-admin authenticated user calling `getDoc(doc(db, 'studio_config', 'security'))` -> Rejected by `isAdmin()`.
5. **Self-Assigned Admin Escalation**: Non-admin user attempting `setDoc(doc(db, 'admins', myUid), { uid: myUid, ... })` -> Rejected by `isAdmin()`.
6. **ID Poisoning / 1.5KB Document ID**: Writing `/catalog_boards/${'a'.repeat(1500)}` -> Rejected by `isValidId(boardId)`.
7. **Client-Forged Timestamp on Lead**: Creating `/leads/lead-1` with `createdAt: Timestamp.fromMillis(0)` instead of `serverTimestamp()` -> Rejected by `incoming().createdAt == request.time`.
8. **Negative/Extreme Pricing Manipulation**: Updating board `priceMultiplier: -5` or `priceMultiplier: 999` -> Rejected by `data.priceMultiplier >= 0.2 && data.priceMultiplier <= 10.0`.
9. **XSS / Invalid Hex Injection in Swatch**: Creating custom swatch with `swatchHex: "red;background:url(...)"` -> Rejected by `isHexColor()` regex `^#[0-9a-fA-F]{6}$`.
10. **Immutable ID Mutation on Update**: Updating `/catalog_boards/rustic-oak` with `{ id: 'different-id', ... }` -> Rejected by `incoming().id == existing().id`.
11. **Oversized Description Payload (DoW)**: Submitting `/leads/lead-2` with `fullName` of 5,000 characters -> Rejected by `data.fullName.size() <= 80`.
12. **Mutating Existing Lead Record**: Attempting `updateDoc(doc(db, 'leads', 'lead-1'), { minKES: 1 })` -> Rejected by `allow update: if false;`.
