# FreshVeg Connect

A full-stack farm-to-table vegetable ordering platform with a customer storefront, an
admin operations dashboard, an in-store POS module, real-time order tracking, and
voice/photo ordering.

## Tech Stack

| Layer        | Technology                                              |
| ------------ | ------------------------------------------------------- |
| Frontend     | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, ShadCN UI |
| Backend      | Node.js, Express.js, TypeScript                         |
| Database     | PostgreSQL + Prisma ORM                                 |
| File Storage | Cloudinary (images + audio)                             |
| Realtime     | Socket.IO                                               |
| Auth         | JWT access + refresh tokens, Role-Based Access Control  |

## Monorepo Layout

```
freshveg-connect/
├── backend/                 # Express + TypeScript API + Socket.IO
│   ├── prisma/              # Prisma schema + migrations
│   └── src/
│       ├── config/          # env, prisma client, cloudinary config
│       ├── controllers/     # HTTP request handlers
│       ├── routes/          # Express routers
│       ├── services/        # Business logic (auth, orders, cloudinary, pos...)
│       ├── middleware/      # auth, rbac, validation, upload, rate-limit, errors
│       ├── socket/          # socket.server, socket.events, socket.middleware
│       ├── utils/           # jwt, password, logger, errors, async-handler
│       ├── types/           # shared TypeScript types
│       ├── app.ts           # Express app factory
│       └── server.ts        # HTTP + Socket.IO bootstrap
├── frontend/                # Next.js 15 app
│   └── src/
│       ├── app/             # App Router pages (customer + admin + pos + auth)
│       ├── components/      # UI + ShadCN components
│       ├── lib/             # api client, socket client, utils
│       ├── hooks/           # useAuth, useSocket, useNotifications
│       └── providers/       # Auth + Socket + Query providers
├── docker-compose.yml       # Postgres + backend + frontend
└── README.md
```

## Architecture Overview

```
                          ┌──────────────────────────────┐
                          │         Next.js 15 (SSR)      │
                          │  Customer / Admin / POS UIs   │
                          └───────────┬───────────┬───────┘
                          REST (JWT)  │           │  WebSocket (JWT)
                                      ▼           ▼
                          ┌───────────────────────────────┐
                          │       Express API server       │
                          │  Controllers → Services → DB    │
                          │  ┌──────────┐  ┌─────────────┐  │
                          │  │  REST    │  │  Socket.IO  │  │
                          │  │  routes  │  │  gateway    │  │
                          │  └────┬─────┘  └──────┬──────┘  │
                          └───────┼───────────────┼─────────┘
                                  │               │
              ┌───────────────────┼───────┐       │ rooms: admin_room,
              ▼                   ▼       ▼       │ customer_{userId}
      ┌──────────────┐   ┌──────────────┐  ┌──────────────┐
      │  PostgreSQL  │   │  Cloudinary  │  │  Connected   │
      │  (Prisma)    │   │  images+audio│  │  clients     │
      └──────────────┘   └──────────────┘  └──────────────┘
```

### Realtime model

- Socket connections are authenticated with the JWT access token.
- On connect, each socket joins `customer_{userId}` (and `admin_room` if role is ADMIN/STAFF).
- Order lifecycle events fan out to the right room (admin sees new orders, the customer
  sees their own status changes).

### Storage model

- Only Cloudinary **URLs / public IDs** are persisted in PostgreSQL (`Attachment` table).
- Binary files never touch the database.
- Folder convention:
  - `freshveg/vegetables` — catalog images
  - `freshveg/orders/images` — customer photo orders
  - `freshveg/orders/audio` — voice orders
  - `freshveg/admin` — admin uploads

## Getting Started

See [`docs/SETUP.md`](docs/SETUP.md), [`docs/TESTING.md`](docs/TESTING.md), and
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

```bash
# 1. Start Postgres (or use docker-compose)
docker compose up -d postgres

# 2. Backend
cd backend
cp .env.example .env       # fill in secrets
npm install
npx prisma migrate dev
npm run seed
npm run dev                # http://localhost:4000

# 3. Frontend
cd ../frontend
cp .env.example .env.local
npm install
npm run dev                # http://localhost:3000
```
