# Production Deployment Guide

## Option A — Docker Compose (single host)

```bash
cp .env.example .env          # set JWT secrets + Cloudinary keys
docker compose build
docker compose up -d
```

This starts Postgres, the backend (auto-runs `prisma migrate deploy`), and the
frontend. Put a TLS-terminating reverse proxy (Nginx/Caddy/Traefik) in front and
point it at:

- `frontend:3000` for the web app
- `backend:4000` for `/api` + Socket.IO (`/socket.io`)

> WebSocket note: ensure the proxy forwards `Upgrade`/`Connection` headers so
> Socket.IO can use the `websocket` transport.

## Option B — Managed platforms

| Component | Suggested host                         | Notes                                        |
| --------- | -------------------------------------- | -------------------------------------------- |
| Frontend  | Vercel                                 | Set `NEXT_PUBLIC_*` env vars                  |
| Backend   | Render / Railway / Fly.io / ECS        | Long-lived process (needed for Socket.IO)    |
| Database  | Neon / Supabase Postgres / RDS         | Set `DATABASE_URL`                           |
| Storage   | Cloudinary                             | Set the three `CLOUDINARY_*` secrets         |

> Do **not** deploy the backend to a pure serverless/lambda runtime — Socket.IO
> needs a persistent connection. Use a container or always-on service.

## Environment variables

### Backend
| Variable | Required | Example |
| -------- | -------- | ------- |
| `NODE_ENV` | yes | `production` |
| `PORT` | no | `4000` |
| `API_PREFIX` | no | `/api/v1` |
| `CLIENT_ORIGIN` | yes | `https://app.freshveg.com` |
| `DATABASE_URL` | yes | `postgresql://…` |
| `JWT_ACCESS_SECRET` | yes | long random string |
| `JWT_REFRESH_SECRET` | yes | long random string |
| `JWT_ACCESS_TTL` | no | `15m` |
| `JWT_REFRESH_TTL` | no | `7d` |
| `CLOUDINARY_CLOUD_NAME` | yes | |
| `CLOUDINARY_API_KEY` | yes | |
| `CLOUDINARY_API_SECRET` | yes | |
| `MAX_IMAGE_SIZE` | no | `5242880` |
| `MAX_AUDIO_SIZE` | no | `10485760` |

### Frontend
| Variable | Required | Example |
| -------- | -------- | ------- |
| `NEXT_PUBLIC_API_URL` | yes | `https://api.freshveg.com` |
| `NEXT_PUBLIC_API_PREFIX` | no | `/api/v1` |
| `NEXT_PUBLIC_SOCKET_URL` | yes | `https://api.freshveg.com` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | no | |

## Release checklist

1. `JWT_*` secrets are unique, long, and stored in a secret manager.
2. `CLIENT_ORIGIN` matches the deployed frontend origin (CORS + cookies).
3. Refresh cookie flags: `secure` + `sameSite=none` in production (already handled).
4. `prisma migrate deploy` runs on deploy (the backend Docker CMD does this).
5. Reverse proxy forwards WebSocket upgrade headers.
6. Rate limits + Helmet are enabled (default in `app.ts`).
7. Cloudinary keys are valid; test one upload after deploy.

## Scaling Socket.IO

For multiple backend instances, add the Redis adapter so rooms work across nodes:

```bash
npm install @socket.io/redis-adapter redis
```

```ts
// in socket.server.ts after creating io
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
const pub = createClient({ url: process.env.REDIS_URL });
const sub = pub.duplicate();
await Promise.all([pub.connect(), sub.connect()]);
io.adapter(createAdapter(pub, sub));
```
