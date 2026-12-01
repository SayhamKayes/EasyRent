# EasyRent — Multi-Category Vehicle Rental Platform

**EasyRent** is a full-stack, multi-category vehicle rental marketplace with dedicated **Car Owner** and **Client** portals, real-time fleet management, and strict **inclusive date-overlap booking protection**.

It supports two production deployment architectures out of the box:
1. **Split Cloud Deployment (Recommended)**: React + Vite frontend on **Vercel** + REST API backend on **Render** (either the included **Node.js/Express** API or the **Django REST Framework + PostgreSQL** API).
2. **Unified Single-Service Deployment**: One Node.js/Express server serving both `/api/*` and the built React SPA (ideal for Render, Railway, Docker, or a VPS).

---

## Table of Contents

1. [Key Features](#key-features)
2. [Tech Stack](#tech-stack)
3. [System Architecture & Diagrams](#system-architecture--diagrams)
   - [High-Level Deployment Architecture](#1-high-level-deployment-architecture)
   - [Database / Entity Relationship Diagram](#2-database--entity-relationship-diagram)
   - [Booking & Date-Overlap Protection Flow](#3-booking--date-overlap-protection-flow)
   - [Role-Based User Flow](#4-role-based-user-flow)
4. [Project Structure (A to Z)](#project-structure-a-to-z)
5. [REST API Reference](#rest-api-reference)
6. [Demo Credentials](#demo-credentials)
7. [Local Setup Guide](#local-setup-guide)
8. [Step-by-Step Deployment Guide (Vercel + Render)](#step-by-step-deployment-guide-vercel--render)
9. [Environment Variables Reference](#environment-variables-reference)
10. [Scripts & Testing](#scripts--testing)

---

## Key Features

- **Dual Account Roles**:
  - **Car Owners** can publish vehicles with custom daily rates and studio presets, pause or resume listings, remove vehicles, track fleet KPIs/revenue, and review or cancel incoming client reservations.
  - **Clients** can browse vehicles by category, search by make/model/city, sort by price or recency, inspect reserved dates on each car, create reservations, and cancel bookings (immediately releasing dates).
- **Six Vehicle Categories**: Electric, SUV, Sports, Sedan, Luxury, and Van.
- **Strict Date-Overlap Protection**: Enforces inclusive date range validation (`startA <= endB && startB <= endA`) on both frontend (live warning before submit) and backend (409 conflict rejection + PostgreSQL row-level locking in Django).
- **Security-First Auth**:
  - Password hashing via Node `crypto.scrypt` with timing-safe verification (Express) or Django PBKDF2 hashers (Django).
  - Signed Bearer tokens (HMAC-SHA256 in Express; SimpleJWT in Django) kept strictly in React memory on the client (never stored in `localStorage`).
  - Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) and strict CORS allowlisting.

---

## Tech Stack

| Layer | Technologies Used |
| --- | --- |
| **Frontend** | React 19, TypeScript 7, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), Lucide React Icons |
| **Typography** | Bricolage Grotesque (Display), DM Sans (Body), IBM Plex Mono (Numeric/Tabular Data) |
| **Backend (Option A — Node.js)** | Node.js 20+, Express 4, `esbuild` production bundler, `dotenv`, HMAC-SHA256 auth, atomic JSON persistence |
| **Backend (Option B — Python)** | Django 5.1, Django REST Framework 3.15, SimpleJWT, `django-cors-headers`, `django-filter`, PostgreSQL (`psycopg2-binary`), Gunicorn, WhiteNoise |
| **Testing & Quality** | TypeScript (`tsc --noEmit`), Node native test runner (`node:test` via `tsx`), Django `TestCase` |
| **Deployment** | Vercel (Frontend SPA), Render (Backend Web Service + optional Managed PostgreSQL), Docker (multi-stage Alpine image) |

---

## System Architecture & Diagrams

### 1. High-Level Deployment Architecture

```mermaid
flowchart LR
    User["Browser / Client Device"] -->|"HTTPS (SPA Routes)"| Vercel["Vercel CDN\nReact 19 + Vite Build (dist/)"]
    Vercel -->|"HTTPS REST API\n(VITE_API_BASE_URL + Bearer Token)"| Render["Render Web Service\nEasyRent REST API"]

    subgraph RenderBackend["Backend Options on Render"]
        Render --> NodeAPI["Option A: Node.js + Express\n(dist/server.mjs)"]
        Render --> DjangoAPI["Option B: Django DRF + Gunicorn\n(Backend/rental/wsgi.py)"]
    end

    NodeAPI --> JsonStore["Persistent Storage\n(DATA_DIR / rental_store.json)"]
    DjangoAPI --> Postgres["Render PostgreSQL\n(DATABASE_URL)"]
```

### 2. Database / Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ VEHICLE : "owns (role=owner)"
    USER ||--o{ BOOKING : "books (role=client)"
    CATEGORY ||--o{ VEHICLE : "classifies"
    VEHICLE ||--o{ BOOKING : "reserved_by"

    USER {
        int id PK
        string email UK
        string full_name
        string phone
        string role "owner | client"
        string password_hash
        datetime date_joined
    }

    CATEGORY {
        int id PK
        string name UK
        string slug UK
        text description
    }

    VEHICLE {
        int id PK
        int owner_id FK
        int category_id FK
        string title
        string make
        string model_name
        int year
        decimal daily_rate
        string location
        int seats
        string transmission "Automatic | Manual"
        string fuel_type "Electric | Hybrid | Petrol | Diesel"
        text description
        string image_url
        boolean is_available
        datetime created_at
    }

    BOOKING {
        int id PK
        int vehicle_id FK
        int client_id FK
        date start_date
        date end_date
        decimal total_price
        string status "pending | confirmed | cancelled"
        text notes
        datetime created_at
    }
```

### 3. Booking & Date-Overlap Protection Flow

```mermaid
sequenceDiagram
    actor Client
    participant UI as React Frontend (Vercel)
    participant API as EasyRent API (Render)
    participant DB as Store / PostgreSQL

    Client->>UI: Select pickup & return dates
    UI->>UI: validateBookingRequest() live preview
    alt Overlapping or invalid dates
        UI-->>Client: Show live conflict banner & disable submit
    else Dates valid locally
        Client->>UI: Click "Confirm Reservation"
        UI->>API: POST /api/bookings/ (Bearer Token)
        API->>API: Verify token & role == "client"
        API->>DB: Fetch active bookings for vehicle (row lock in PostgreSQL)
        API->>API: Check startA <= endB AND startB <= endA
        alt Overlap detected
            API-->>UI: 409 Conflict (existing date range)
            UI-->>Client: Display server conflict alert
        else No overlap
            API->>DB: Save confirmed booking & compute total_price
            API-->>UI: 201 Created (Booking JSON)
            UI-->>Client: Show confirmation & refresh vehicle calendar
        end
    end
```

### 4. Role-Based User Flow

```mermaid
flowchart TD
    Landing["Home Page (/)"] --> Browse["Browse Fleet (/fleet)"]
    Browse --> Detail["Vehicle Detail (/vehicle/:id)"]
    Landing --> Auth["Sign In / Register (/auth)"]

    Auth -->|"role = client"| ClientPortal["Client Experience"]
    ClientPortal --> Browse
    Detail -->|"Valid non-overlapping dates"| CreateBooking["POST /api/bookings/"]
    CreateBooking --> MyBookings["My Bookings (/bookings)"]
    MyBookings -->|"Cancel"| ReleaseDates["Dates Immediately Released"]

    Auth -->|"role = owner"| OwnerPortal["Owner Dashboard (/owner)"]
    OwnerPortal --> AddCar["List New Vehicle Modal"]
    OwnerPortal --> ToggleCar["Pause / Resume / Remove Vehicle"]
    OwnerPortal --> ManageBookings["View & Cancel Incoming Reservations"]
```

---

## Project Structure (A to Z)

```text
easyRent/
├── index.html                      # HTML entry, EasyRent SEO meta tags, Google Fonts, favicon
├── package.json                    # Dependencies and dev/build/start/test/lint scripts
├── package-lock.json               # Deterministic npm lockfile
├── tsconfig.json                   # TypeScript compiler configuration
├── vite.config.ts                  # Vite 8 + React + Tailwind v4 + static asset copy plugin
├── vercel.json                     # Vercel frontend build & SPA rewrite configuration
├── render.yaml                     # Render backend blueprint configuration
├── Dockerfile                      # Multi-stage Node 22 Alpine production container
├── .dockerignore                   # Docker build exclusions
├── Procfile                        # PaaS web process command (web: npm start)
├── .env.example                    # Environment variable template for Node/Frontend
├── .gitignore                      # Git ignore rules for Node, Python, IDE, OS & caches
├── server.ts                       # Full-stack / API-only Express server (bundles to dist/server.mjs)
│
├── public/
│   └── favicon.svg                 # EasyRent SVG brand favicon
│
├── src/                            # React + TypeScript Frontend
│   ├── main.tsx                    # React 19 root mount
│   ├── App.tsx                     # AuthProvider + RentalProvider + AppRouter wrapper
│   ├── index.css                   # Tailwind v4 theme variables, typography & base styles
│   ├── App.css                     # Display font utility
│   ├── assets/images/              # Built-in studio vehicle photography presets
│   ├── Context/
│   │   ├── AuthContext.tsx         # In-memory Bearer token & user session state
│   │   └── RentalContext.tsx       # Client-side router + fleet/categories/bookings state
│   ├── hooks/
│   │   ├── useAuth.ts              # Auth context consumer hook
│   │   ├── useVehicles.ts          # Vehicle filtering, searching, sorting hook
│   │   └── useBookings.ts          # Bookings & navigation hooks
│   ├── Layouts/
│   │   └── MainLayout.tsx          # Sticky Navbar + main content + Footer shell
│   ├── routers/
│   │   └── AppRouter.tsx           # Route view switcher (home, fleet, vehicle, auth, owner, bookings)
│   ├── components/
│   │   ├── Navbar.tsx              # Responsive desktop/mobile header & role-aware links
│   │   ├── Footer.tsx              # Site footer with quick category links
│   │   ├── CategoryFilter.tsx      # Interactive category filter pills
│   │   ├── VehicleCard.tsx         # Fleet grid vehicle card
│   │   ├── VehicleImage.tsx        # Image renderer with clean fallback placeholder
│   │   └── AddVehicleModal.tsx     # Car Owner modal to publish new vehicles
│   ├── pages/
│   │   ├── HomePage.tsx            # Hero, KPI strip, categories, featured fleet, role CTAs
│   │   ├── BrowseVehiclesPage.tsx  # Filterable/searchable/sortable fleet catalog
│   │   ├── VehicleDetailPage.tsx   # Specs, reserved dates schedule, live booking form
│   │   ├── AuthPage.tsx            # Sign in / Register with role selector & demo autofill
│   │   ├── OwnerDashboardPage.tsx  # Owner KPIs, vehicle CRUD controls, incoming bookings table
│   │   └── ClientBookingsPage.tsx  # Client reservation history & cancellation controls
│   └── services/
│       ├── types.ts                # Shared TypeScript interfaces (User, Vehicle, Booking, Category)
│       ├── api.ts                  # Typed HTTP client reading VITE_API_BASE_URL
│       ├── bookingRules.ts         # Shared date validation, overlap detection & price calculator
│       └── bookingRules.test.ts    # Unit test suite for booking rules & image URL safety
│
└── Backend/                        # Optional Django REST Framework + PostgreSQL Backend
    ├── manage.py                   # Django CLI entry point
    ├── requirements.txt            # Python production dependencies (Django, DRF, Gunicorn, WhiteNoise)
    ├── .env.example                # Environment variable template for Django
    ├── rental/                     # Django project package (settings.py, urls.py, wsgi.py, asgi.py)
    ├── core/                       # Shared TimeStampedModel & role permissions (IsCarOwner, IsClient)
    ├── users/                      # Custom email-based User model + Register/Login/JWT/Me endpoints
    ├── vehicles/                   # Category & Vehicle models, serializers, ViewSets & tests
    ├── bookings/                   # Booking model with overlap checks, row locking & tests
    └── api/                        # API root router & /api/health/ endpoint
```

---

## REST API Reference

Base URL: `/api` (same-origin) or `https://<your-render-backend>.onrender.com/api`

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Lightweight load-balancer health check (Express) |
| `GET` | `/api/health/` | Public | API status & service metadata |
| `POST` | `/api/auth/register/` | Public | Register a new `owner` or `client` account |
| `POST` | `/api/auth/login/` | Public | Sign in and receive `{ user, access }` token |
| `GET` | `/api/auth/me/` | Bearer | Retrieve current authenticated user profile |
| `GET` | `/api/categories/` | Public | List all vehicle categories with vehicle counts |
| `GET` | `/api/vehicles/` | Public | List vehicles (supports `?category=`, `?search=`, `?sort=`, `?owner=`) |
| `GET` | `/api/vehicles/:id/` | Public | Retrieve vehicle details + active `booked_dates` |
| `POST` | `/api/vehicles/` | Bearer (`owner`) | Publish a new vehicle listing |
| `PATCH` | `/api/vehicles/:id/` | Bearer (`owner`) | Pause/resume availability or update rate/location/title |
| `DELETE` | `/api/vehicles/:id/` | Bearer (`owner`) | Delete an owned vehicle listing |
| `GET` | `/api/bookings/` | Bearer | Client sees own bookings; Owner sees bookings on owned vehicles |
| `POST` | `/api/bookings/` | Bearer (`client`) | Create a conflict-checked reservation (`409` on overlap) |
| `PATCH` | `/api/bookings/:id/status/` | Bearer | Cancel booking (client or owner) or confirm (owner) |

---

## Demo Credentials

The Node.js/Express backend automatically seeds 6 vehicles across all 6 categories plus two ready-to-test demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| **Car Owner** | `owner@easyrent.app` | `OwnerPass123!` |
| **Client** | `client@easyrent.app` | `ClientPass123!` |

---

## Local Setup Guide

### Option A: Quick Start (React Frontend + Node.js/Express Backend)

**Prerequisites**: Node.js `>= 20` and `npm`

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd easyRent

# 2. Install dependencies
npm install

# 3. (Optional) Create local environment file
cp .env.example .env

# 4. Run full-stack development server (Express API + Vite HMR)
npm run dev
```

Open **http://localhost:3000** in your browser.

To test the compiled production build locally:

```bash
npm run build
npm start
```

### Option B: Local Django + PostgreSQL Backend

**Prerequisites**: Python `3.11+` and PostgreSQL

```bash
cd Backend
python -m venv rental_env

# Windows (PowerShell)
.\rental_env\Scripts\Activate.ps1
# macOS / Linux
# source rental_env/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit Backend/.env -> set DJANGO_DEBUG=True and your local PostgreSQL credentials

python manage.py makemigrations
python manage.py migrate
python manage.py runserver 8000
```

Then point the React frontend to Django by creating a `.env.local` in the project root:

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

Run `npm run dev` in the root folder.

---

## Step-by-Step Deployment Guide (Vercel + Render)

Follow these steps in order to deploy the **Backend on Render** and the **Frontend on Vercel**.

### Step 1: Push Your Code to GitHub

```bash
git add .
git commit -m "Prepare EasyRent for Vercel and Render deployment"
git push -u origin main
```

*(All unnecessary files like `node_modules/`, `dist/`, `.data/`, `.env`, `.aistudio/`, and `Backend/rental_env/` are automatically excluded by `.gitignore`.)*

---

### Step 2: Deploy the Backend on Render

Choose **either** Option A (fastest, zero database setup) **or** Option B (Django + PostgreSQL).

#### Option A: Deploy Node.js/Express Backend on Render (Recommended — Fastest)

1. Go to **[render.com](https://render.com)** → Sign in with GitHub.
2. Click **New +** → **Web Service** → Connect your `easyRent` GitHub repository.
3. Configure the service:
   - **Name**: `easyrent-api`
   - **Runtime**: `Node`
   - **Root Directory**: *(leave empty)*
   - **Build Command**: `npm ci && npm run build:server`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/health`
4. Add **Environment Variables**:
   - `NODE_ENV` = `production`
   - `SESSION_SECRET` = *(generate a random 64-char hex string, e.g. via `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`, or click Generate)*
   - `CORS_ALLOWED_ORIGINS` = `http://localhost:3000` *(you will update this with your Vercel URL in Step 4)*
   - *(Optional paid/disk tier)* Mount a Render Persistent Disk at `/var/data` and set `DATA_DIR=/var/data` so bookings survive restarts.
5. Click **Create Web Service** and wait for the deploy to turn **Live**.
6. Copy your live Render URL (example: `https://easyrent-api.onrender.com`) and verify `https://easyrent-api.onrender.com/api/health/` returns `{"service":"EasyRent REST API","status":"ok"}`.

#### Option B: Deploy Django + PostgreSQL Backend on Render

1. On Render, click **New +** → **PostgreSQL** → Create a database (e.g., `easyrent-db`) and copy its **Internal Database URL**.
2. Click **New +** → **Web Service** → Connect your `easyRent` repository.
3. Configure the service:
   - **Name**: `easyrent-django-api`
   - **Runtime**: `Python 3`
   - **Root Directory**: `Backend`
   - **Build Command**: `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate`
   - **Start Command**: `gunicorn rental.wsgi:application --bind 0.0.0.0:$PORT`
   - **Health Check Path**: `/api/health/`
4. Add **Environment Variables**:
   - `DJANGO_DEBUG` = `False`
   - `DJANGO_SECRET_KEY` = *(strong random secret key)*
   - `DJANGO_ALLOWED_HOSTS` = `easyrent-django-api.onrender.com`
   - `DATABASE_URL` = *(paste the Render PostgreSQL Internal Database URL)*
   - `CORS_ALLOWED_ORIGINS` = `http://localhost:3000` *(update with Vercel URL in Step 4)*
   - `CSRF_TRUSTED_ORIGINS` = `https://easyrent-django-api.onrender.com`
5. Click **Create Web Service** and copy your live Render URL.

---

### Step 3: Deploy the Frontend on Vercel

1. Go to **[vercel.com](https://vercel.com)** → Sign in with GitHub.
2. Click **Add New...** → **Project** → Import your `easyRent` repository.
3. Verify Build & Output Settings (auto-detected from `vercel.json`):
   - **Framework Preset**: `Vite`
   - **Root Directory**: `./`
   - **Build Command**: `npm run build:client`
   - **Output Directory**: `dist`
4. Open **Environment Variables** and add:
   - **Key**: `VITE_API_BASE_URL`
   - **Value**: `https://<your-render-service>.onrender.com/api` *(replace with your real Render URL from Step 2; no trailing slash needed)*
5. Click **Deploy**.
6. Once live, copy your Vercel domain (example: `https://easyrent.vercel.app`).

---

### Step 4: Connect CORS on Render (Final Link)

1. Go back to your Render Backend service → **Environment**.
2. Update `CORS_ALLOWED_ORIGINS` to your live Vercel URL:
   ```text
   https://easyrent.vercel.app
   ```
   *(If you use a custom domain too, separate them with commas: `https://easyrent.vercel.app,https://easyrent.com`)*
3. Save changes — Render will automatically redeploy in ~30 seconds.
4. Open your Vercel URL, sign in with `owner@easyrent.app` / `OwnerPass123!` or register a new account, and test browsing, listing, and booking!

> **Note on Render Free Tier**: Free Render web services spin down after 15 minutes of inactivity, so the very first API request after idling may take 20–50 seconds to wake up. Subsequent requests are fast.

---

### Alternative: Deploy via Docker

```bash
docker build -t easyrent .
docker run -d \
  -p 3000:3000 \
  -e SESSION_SECRET="$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")" \
  -v easyrent_data:/app/.data \
  --name easyrent \
  easyrent
```

---

## Environment Variables Reference

### Root / Node.js & Frontend (`.env.example`)

| Variable | Where Set | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Vercel (Build-time) | Live backend API base URL (e.g. `https://easyrent-api.onrender.com/api`). Defaults to `/api` for unified hosting. |
| `PORT` | Render / Server | Port to bind (automatically provided by Render; defaults to `3000`). |
| `NODE_ENV` | Render / Server | Set to `production` on live servers. |
| `SESSION_SECRET` | Render / Server | Strong random 32+ char secret for signing Bearer auth tokens. |
| `CORS_ALLOWED_ORIGINS` | Render / Server | Comma-separated frontend origins allowed to call `/api/*` (e.g. `https://easyrent.vercel.app`). |
| `DATA_DIR` | Render / Server | Optional path for persistent JSON data storage (default `.data`). |

### Django Backend (`Backend/.env.example`)

| Variable | Description |
| --- | --- |
| `DJANGO_SECRET_KEY` | Required strong secret key when `DJANGO_DEBUG=False` |
| `DJANGO_DEBUG` | `True` locally, `False` on live servers |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated hostnames (e.g. `easyrent-django-api.onrender.com`) |
| `DATABASE_URL` | Full PostgreSQL connection string (used automatically on Render) |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT` | Individual PostgreSQL settings (fallback when `DATABASE_URL` is unset) |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed frontend origins |
| `CSRF_TRUSTED_ORIGINS` | Comma-separated trusted HTTPS origins |

---

## Scripts & Testing

| Command | Description |
| --- | --- |
| `npm run dev` | Start local Express API + Vite dev server with HMR |
| `npm run build` | Build both React frontend (`dist/`) and Express server (`dist/server.mjs`) |
| `npm run build:client` | Build only the React frontend (`dist/`) — used by Vercel |
| `npm run build:server` | Bundle only the Express API server (`dist/server.mjs`) — used by Render |
| `npm start` | Run the compiled production server (`node dist/server.mjs --prod`) |
| `npm run lint` | Run TypeScript static type-checking (`tsc --noEmit`) |
| `npm test` | Run booking date-overlap & URL validation unit tests |
| `npm run clean` | Remove generated `dist/` build artifacts |
