# ZEVRN Firestore Security Specification

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only exist for a verified authenticated user whose `uid` matches `{userId}` and whose `role` is `'customer'`. Users cannot self-assign admin privileges.
2. A `WishlistItem` at `/users/{userId}/wishlist/{productId}` and `BagItem` at `/users/{userId}/bag/{itemKey}` cannot exist without a parent `/users/{userId}` document (Master Gate), and `userId` must match `request.auth.uid`.
3. A `CustomerOrder` at `/orders/{orderId}` can only be read or created by the verified owner (`userUid == request.auth.uid`) or an admin, and terminal statuses (`DELIVERED`, `CANCELLED`, `RETURNED`) are locked against non-admin updates.
4. `CatalogProduct` writes at `/products/{productId}` and `AdminMembership` writes at `/admins/{userId}` are restricted strictly to verified admins (`admins/{uid}` or verified `zevrn74@gmail.com`).
5. All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars), every string enforces explicit `.size()` bounds, and timestamps (`createdAt`, `updatedAt`) enforce `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unverified Email Admin Spoof**: `request.auth.token.email == 'zevrn74@gmail.com'` with `email_verified: false` writing `/products/1` -> `PERMISSION_DENIED`.
2. **Self-Assigned Admin Role in User Profile**: `POST /users/{uid}` with `{ uid, displayName, email, role: 'admin', ... }` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Wishlist Create**: `POST /users/{uid}/wishlist/1` with extra `{ isFeatured: true }` -> `PERMISSION_DENIED`.
4. **Cross-User Identity Spoof on Wishlist**: User A writes `/users/{userB}/wishlist/1` with `userId: userA` -> `PERMISSION_DENIED`.
5. **Orphaned Subcollection Without Parent Profile**: Creating `/users/{uid}/wishlist/1` when `/users/{uid}` does not exist -> `PERMISSION_DENIED`.
6. **PII Leak via Cross-User Get**: User A calling `get(/users/{userB})` or `get(/orders/{orderB})` -> `PERMISSION_DENIED`.
7. **Blanket List Query Scraping**: User A listing `/orders` without owner filter -> `PERMISSION_DENIED`.
8. **1MB ID Poisoning**: Creating `/users/{'a'.repeat(300)}` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Creating `/orders/ZEVRN-1` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: Updating `/orders/ZEVRN-1` to change `userUid` or `orderNumber` -> `PERMISSION_DENIED`.
11. **Terminal State Bypass**: Non-admin updating `/orders/ZEVRN-1` after `orderStatus == 'DELIVERED'` -> `PERMISSION_DENIED`.
12. **Type Poisoning on Catalog Update**: Unauthenticated or non-admin writing `sellingPrice: "free"` to `/products/1` -> `PERMISSION_DENIED`.
