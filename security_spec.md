# Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every document inside `/shops/{shopId}` and its subcollections belongs to an authenticated verified owner (`ownerUid == request.auth.uid`) or verified shop staff member, with bootstrapped owner `brwaomar08@gmail.com` (`email_verified == true`).
2. `publicTracking/{trackingCode}` documents contain strictly non-PII status fields (`repairNumber`, `deviceBrand`, `deviceModel`, `status`, `expectedDeliveryDate`, `branchName`, optional `orderType`, `updatedAt`, `ownerUid`) and only allow single-document `get` (never `list`) so unauthenticated customers scanning a QR code can only view their exact repair or software order number.
3. Terminal states (`Delivered` on `repairs`, `Completed` on `sales` unless admin override) cannot be overwritten arbitrarily by non-admin callers.
4. `ownerUid` and `createdAt` are immutable after document creation.
5. Every string field is strictly bounded by `.size()` limits to prevent storage exhaustion.

## 2. The Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/shops/main/customers/c1` (PII protection)
2. Unauthenticated `list` on `/publicTracking` (prevents enumeration of repair orders)
3. Spoofed `ownerUid` on create (`ownerUid: "victim_uid"` while authenticated as `"attacker_uid"`)
4. Unverified email admin spoof (`email: "brwaomar08@gmail.com"`, `email_verified: false`)
5. Shadow field injection (`isAdmin: true` or `extraGhost: "x"`) on `customers` create
6. Oversized document ID (`1500` chars) on `/shops/main/repairs/{id}` (`isValidId` guard)
7. Client-forged `createdAt` timestamp (not equal to `request.time`)
8. Mutating `ownerUid` during update on `repairs`
9. Updating a `Delivered` repair order as a non-admin user (terminal state lock)
10. Negative `servicePrice` or oversized `problemDescription` (`> 600` chars)
11. Unauthenticated write to `/publicTracking/REP-1001`
12. Cross-tenant `list` query on `/shops/otherShop/sales` by non-member
13. Tenant squatting / probing `/shops/main-shop` or `/shops/shop-victim` `get` or `create` by a different verified user (non-owner users may only access `/shops/shop-${request.auth.uid}` or shops where they are an explicit member)
14. Unfiltered `list` query on `/shops/shop-${request.auth.uid}/repairs` without `where('ownerUid', '==', request.auth.uid)` (rule requires `resource.data.ownerUid == request.auth.uid` even on own shop path)
