# FreshVeg Connect — Architecture & Database Design

## 1. System components

| Component        | Responsibility                                                            |
| ---------------- | ------------------------------------------------------------------------- |
| Next.js frontend | Customer storefront, admin dashboard, POS terminal, auth UI               |
| Express API      | REST endpoints, business logic, validation, RBAC                          |
| Socket.IO gateway| Authenticated realtime channel for order events + notifications           |
| PostgreSQL       | Source of truth for users, orders, vegetables, attachments, notifications |
| Cloudinary       | Object storage for images + audio; returns optimized/responsive URLs      |

## 2. Roles (RBAC)

| Role      | Capabilities                                                                |
| --------- | --------------------------------------------------------------------------- |
| CUSTOMER  | Browse catalog, place text/voice/photo orders, track orders, notifications  |
| STAFF     | Operate POS, view + advance orders, manage inventory stock                  |
| ADMIN     | Everything STAFF can do + manage users, full inventory CRUD, analytics      |

## 3. Entity model

```
User 1───* Order 1───* OrderItem *───1 Vegetable
  │           │
  │           ├───* Attachment        (image/audio for photo & voice orders)
  │           └───* OrderTracking     (status history timeline)
  │
  ├───* Notification
  ├───* RefreshToken
  └───* AuditLog

Vegetable 1───* Attachment            (catalog images)
Sale (POS) 1───* SaleItem *───1 Vegetable
```

### 3.1 Tables

**users**
| column | type | notes |
| ------ | ---- | ----- |
| id | uuid (pk) | |
| email | text unique | |
| password_hash | text | bcrypt |
| name | text | |
| phone | text? | |
| role | enum(CUSTOMER, STAFF, ADMIN) | default CUSTOMER |
| address | text? | |
| avatar_url | text? | Cloudinary url |
| is_active | bool | default true |
| created_at / updated_at | timestamptz | |

**vegetables**
| column | type | notes |
| ------ | ---- | ----- |
| id | uuid (pk) | |
| name | text | |
| slug | text unique | |
| category | enum(LEAFY, ROOT, FRUIT, HERB, OTHER) | |
| price | decimal(10,2) | per unit |
| unit | text | e.g. kg, bunch |
| stock_qty | decimal(10,2) | |
| low_stock_threshold | decimal(10,2) | |
| image_url | text? | primary Cloudinary url |
| image_public_id | text? | for deletion/transform |
| is_active | bool | |
| created_at / updated_at | timestamptz | |

**orders**
| column | type | notes |
| ------ | ---- | ----- |
| id | uuid (pk) | |
| order_number | text unique | human friendly e.g. ORD-3421 |
| customer_id | uuid (fk users) | |
| type | enum(TEXT, VOICE, PHOTO) | how it was placed |
| status | enum(SUBMITTED, VIEWED, APPROVED, PREPARING, OUT_FOR_DELIVERY, DELIVERED, CANCELLED) | |
| channel | enum(ONLINE, POS) | default ONLINE |
| notes | text? | free text order or transcription |
| subtotal | decimal(10,2) | |
| total | decimal(10,2) | |
| delivery_address | text? | |
| created_at / updated_at | timestamptz | |

**order_items**
| id | uuid pk |
| order_id | uuid fk |
| vegetable_id | uuid fk? | nullable for free-form voice/photo orders |
| name_snapshot | text | name captured at order time |
| quantity | decimal(10,2) |
| unit_price | decimal(10,2) |
| line_total | decimal(10,2) |

**attachments**
| id | uuid pk |
| order_id | uuid fk? |
| vegetable_id | uuid fk? |
| kind | enum(IMAGE, AUDIO) |
| url | text | Cloudinary secure_url |
| public_id | text | Cloudinary public_id |
| format | text? |
| bytes | int? |
| width / height | int? | images only |
| duration | float? | audio only |
| created_at | timestamptz |

**order_tracking**
| id | uuid pk |
| order_id | uuid fk |
| status | enum (same as order status) |
| note | text? |
| actor_id | uuid fk users? | who changed it |
| created_at | timestamptz |

**notifications**
| id | uuid pk |
| user_id | uuid fk |
| type | text | event name e.g. orderApproved |
| title | text |
| body | text? |
| data | jsonb? | payload (orderId etc.) |
| is_read | bool | default false |
| created_at | timestamptz |

**sales** (POS)
| id | uuid pk |
| sale_number | text unique |
| cashier_id | uuid fk users |
| customer_id | uuid fk users? | optional walk-in |
| payment_method | enum(CASH, CARD, UPI) |
| subtotal / tax / total | decimal(10,2) |
| created_at | timestamptz |

**sale_items**
| id | uuid pk |
| sale_id | uuid fk |
| vegetable_id | uuid fk |
| quantity / unit_price / line_total | decimal |

**refresh_tokens**
| id | uuid pk |
| user_id | uuid fk |
| token_hash | text | sha256 of refresh token |
| expires_at | timestamptz |
| revoked_at | timestamptz? |
| created_at | timestamptz |

**audit_logs**
| id | uuid pk |
| actor_id | uuid fk users? |
| action | text |
| entity | text |
| entity_id | text? |
| metadata | jsonb? |
| ip | text? |
| created_at | timestamptz |

## 4. Order status lifecycle → realtime event

| Status transition         | Socket event       | Target room          |
| ------------------------- | ------------------ | -------------------- |
| created (TEXT)            | `newOrder` / `newTextOrder`  | `admin_room`         |
| created (VOICE)           | `newVoiceOrder`    | `admin_room`         |
| created (PHOTO)           | `newPhotoOrder`    | `admin_room`         |
| user registers            | `newCustomerRegistration` | `admin_room` |
| → VIEWED                  | `orderViewed`      | `customer_{id}`      |
| voice reviewed            | `voiceReviewed`    | `customer_{id}`      |
| photo reviewed            | `photoReviewed`    | `customer_{id}`      |
| → APPROVED                | `orderApproved`    | `customer_{id}`      |
| → PREPARING               | `orderPreparing`   | `customer_{id}`      |
| → OUT_FOR_DELIVERY        | `outForDelivery`   | `customer_{id}`      |
| → DELIVERED               | `orderDelivered`   | `customer_{id}`      |
| any notification          | `newNotification`  | `customer_{id}`      |

## 5. Security controls

- JWT access token (short TTL) + refresh token (rotated, hashed at rest).
- Socket handshake authenticated via access token; unauthorized sockets rejected.
- File uploads: MIME + extension allowlist, per-type size limits, Cloudinary signed uploads.
- Rate limiting on auth + upload routes.
- Zod input validation on every mutating endpoint.
- Audit logging for privileged actions.
- Centralized error handler that never leaks stack traces in production.
