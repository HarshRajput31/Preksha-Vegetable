# Local Setup

## Prerequisites

- Node.js 20+ (22 recommended)
- PostgreSQL 14+ (or Docker)
- A Cloudinary account (free tier works)

## 1. Database

Use Docker for a quick Postgres instance:

```bash
docker compose up -d postgres
```

Or point `DATABASE_URL` at any existing PostgreSQL server.

## 2. Backend

```bash
cd backend
cp .env.example .env
# Fill in DATABASE_URL, JWT secrets, and Cloudinary keys.

npm install
npx prisma generate
npx prisma migrate deploy   # applies prisma/migrations/0001_init
npm run seed                # demo users + vegetables
npm run dev                 # http://localhost:4000/api/v1/health
```

Demo accounts (password `Password123!`):

| Role     | Email                |
| -------- | -------------------- |
| Admin    | admin@freshveg.app   |
| Staff    | staff@freshveg.app   |
| Customer | sarah@freshveg.app   |

## 3. Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev                 # http://localhost:3000
```

## 4. Cloudinary

1. Create a free account at cloudinary.com.
2. From the dashboard, copy **Cloud name**, **API Key**, **API Secret**.
3. Put them in `backend/.env` (and the cloud name in `frontend/.env.local`).
4. Uploads automatically organize into:
   - `freshveg/vegetables`
   - `freshveg/orders/images`
   - `freshveg/orders/audio`
   - `freshveg/admin`

No bucket setup is required; folders are created on first upload.
