# EasyRent

Multi-category vehicle rental marketplace with dedicated **Car Owner** and **Client** portals, fleet management, and strict date-overlap booking protection.

## Features

- **Role-based accounts**: Register and sign in as a **Car Owner** (publish, pause/resume, and remove vehicles; view/cancel incoming reservations) or a **Client** (browse fleet, reserve dates, manage/cancel trips).
- **Multi-category fleet**: Electric, SUV, Sports, Sedan, Luxury, and Van filtering with live search and rate sorting.
- **Overlap-protected reservations**: Inclusive date-range conflict checks enforced on both client and server (`startA <= endB && startB <= endA`).
- **Dual backend support**: Ships with a self-contained Node.js/Express full-stack server (serves both `/api/*` and the built React SPA) plus an optional Django REST Framework + PostgreSQL backend in `Backend/`.

## Demo Accounts (Seeded Automatically)

- **Car Owner**: `owner@easyrent.app` / `OwnerPass123!`
- **Client**: `client@easyrent.app` / `ClientPass123!`

## Local Development

**Prerequisites**: Node.js `>= 20`

```bash
npm install
npm run dev
```

The app runs at `http://localhost:3000`.

### Scripts

- `npm run dev` — Start Express + Vite dev server with HMR
- `npm run build` — Build React frontend (`dist/`) and bundle production server (`dist/server.mjs`)
- `npm start` — Run the production server (`node dist/server.mjs --prod`)
- `npm run lint` — TypeScript type-check (`tsc --noEmit`)
- `npm test` — Run booking validation unit tests

## Deploying to a Live Server

### Environment Variables

Copy `.env.example` to `.env` (or set these in your hosting provider's dashboard):

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No (default `3000`) | Listening port (set automatically by Render, Railway, Fly.io, Heroku) |
| `NODE_ENV` | Recommended (`production`) | Enables production mode |
| `SESSION_SECRET` | Recommended | Strong random string (32+ chars) for signing auth tokens |
| `DATA_DIR` | Optional | Directory for persistent JSON data store (point to a mounted volume) |
| `CORS_ALLOWED_ORIGINS` | Optional | Comma-separated origins if frontend and API are hosted on different domains |
| `VITE_API_BASE_URL` | Optional (build-time) | Custom API base URL if connecting the frontend to a separate backend (e.g. Django) |

### Option 1: Render / Railway / Heroku / PaaS

This repository includes `render.yaml` and `Procfile`.

- **Build command**: `npm install && npm run build`
- **Start command**: `npm start`
- **Health check path**: `/health`

### Option 2: Docker

```bash
docker build -t easyrent .
docker run -d \
  -p 3000:3000 \
  -e SESSION_SECRET="$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")" \
  -v easyrent_data:/app/.data \
  --name easyrent \
  easyrent
```

### Option 3: VPS / Linux Server (with PM2 + Nginx)

```bash
npm ci
npm run build
cp .env.example .env
# Edit .env and set a strong SESSION_SECRET
pm2 start npm --name easyrent -- start
pm2 save
```

Reverse-proxy port `3000` with Nginx or Caddy for HTTPS.

### Option 4: Separate Django + PostgreSQL Backend (`Backend/`)

```bash
cd Backend
python -m venv rental_env
source rental_env/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Configure PostgreSQL, DJANGO_SECRET_KEY, DJANGO_ALLOWED_HOSTS, CORS_ALLOWED_ORIGINS, CSRF_TRUSTED_ORIGINS
python manage.py migrate
python manage.py collectstatic --noinput
gunicorn rental.wsgi:application --bind 0.0.0.0:8000
```

Then build the frontend with `VITE_API_BASE_URL=https://api.yourdomain.com/api npm run build:client` and serve `dist/`.
