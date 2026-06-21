# Testing Checklist

## Auth & RBAC
- [ ] Register a new customer → 201, access token returned, refresh cookie set.
- [ ] Admin receives `newCustomerRegistration` on registration.
- [ ] Login with wrong password → 401.
- [ ] Access protected route without token → 401.
- [ ] Customer hitting an admin route → 403.
- [ ] Access token expires → silent refresh issues a new one (rotation revokes the old).
- [ ] Logout revokes the refresh token (subsequent refresh → 401).

## Catalog & Inventory
- [ ] Public catalog lists active vegetables.
- [ ] Admin/staff can create, update, delete vegetables.
- [ ] Vegetable image upload → stored in `freshveg/vegetables`, URL saved in DB.
- [ ] Deleting a vegetable removes its Cloudinary asset.
- [ ] Low-stock items flagged when `stockQty <= lowStockThreshold`.

## Orders (text / voice / photo)
- [ ] Text order decrements stock and computes totals correctly.
- [ ] Ordering more than stock → 400.
- [ ] Voice order: record/upload audio → stored in `freshveg/orders/audio`.
- [ ] Photo order: up to 5 images → stored in `freshveg/orders/images`.
- [ ] Only Cloudinary URLs (never binaries) are persisted.
- [ ] New order pushes `newOrder` + type-specific event to `admin_room`.

## Realtime (Socket.IO)
- [ ] Socket without token is rejected.
- [ ] Socket with valid token joins `customer_{id}` (+ `admin_room` if staff/admin).
- [ ] Admin dashboard shows new orders instantly.
- [ ] Status change emits the mapped event to `customer_{id}` only.
- [ ] Customer order/tracking page updates live without refresh.
- [ ] Notification bell increments and toasts on `newNotification`.
- [ ] Reconnect after network drop re-joins rooms (offline recovery).

## Order workflow
- [ ] SUBMITTED → VIEWED → APPROVED → PREPARING → OUT_FOR_DELIVERY → DELIVERED.
- [ ] Each transition writes an `OrderTracking` row + a `Notification`.
- [ ] Cancel sets CANCELLED and notifies the customer.

## POS
- [ ] Add products, adjust quantities, choose payment method.
- [ ] Checkout creates a `Sale` + `SaleItem`s and decrements stock atomically.
- [ ] Today summary reflects new sales.
- [ ] POS is inaccessible to CUSTOMER role.

## Uploads / validation / security
- [ ] Unsupported file type (e.g. `.gif`, `.pdf`) → 415.
- [ ] Oversized file → 413 / upload error.
- [ ] Rate limiting kicks in on auth + upload endpoints.
- [ ] Signed-upload endpoint returns a valid signature for allowed folders only.
- [ ] Error responses never include stack traces in production.

## Suggested automated tests
- Unit: `auth.service` (hash/verify, token rotation), `order.service` (totals, stock).
- Integration: supertest against `/api/v1/*` with a test Postgres schema.
- Socket: `socket.io-client` connecting with a signed JWT and asserting room events.

Run backend unit tests:

```bash
cd backend && npm test
```
