# EasyRent | Frontend (React + TypeScript + Vite)

**EasyRent** is a multi-category vehicle rental marketplace with dedicated **Car Owner** and **Client** portals, real-time fleet management, and strict **inclusive date-overlap booking protection**.

This repository contains the **Frontend SPA** (deployed on **Vercel**), designed to connect to the separate **EasyRent Django REST Framework + PostgreSQL Backend** repository (deployed on **Render**).

---

## Table of Contents

1. [Key Features](#key-features)
2. [Tech Stack](#tech-stack)
3. [System Architecture & Diagrams](#system-architecture--diagrams)
   - [Two-Repo Deployment Architecture](#1-two-repo-deployment-architecture)
   - [Database Entity Relationship Diagram](#2-database-entity-relationship-diagram)
   - [Booking & Date-Overlap Protection Flow](#3-booking--date-overlap-protection-flow)
   - [Role-Based User Journey](#4-role-based-user-journey)
4. [Frontend Project Structure (A to Z)](#frontend-project-structure-a-to-z)
5. [REST API Contract](#rest-api-contract)
6. [Demo Credentials](#demo-credentials)
7. [Local Setup Guide](#local-setup-guide)
8. [Step-by-Step Deployment Guide (Two Separate Repos: Render + Vercel)](#step-by-step-deployment-guide-two-separate-repos-render--vercel)
9. [Environment Variables Reference](#environment-variables-reference)
10. [Scripts & Testing](#scripts--testing)

---

## Key Features

- **Role-Based Portals**:
  - **Car Owners** can list vehicles across 6 categories, set daily rates, pause/resume or remove vehicles, view fleet KPIs/revenue, and cancel incoming client reservations.
  - **Clients** can filter vehicles by category, search by brand/model/city, sort by rate or newest, inspect reserved date ranges on each vehicle, book open dates, and cancel bookings (immediately freeing those dates).
- **Six Vehicle Categories**: Electric, SUV, Sports, Sedan, Luxury, and Van.
- **Double-Layer Date-Overlap Protection**: Inclusive date collision validation (`startA <= endB && startB <= endA`) runs live on the frontend before submission and is strictly enforced on the Django + PostgreSQL backend with row-level locking (`select_for_update`).
- **Secure In-Memory Auth**: JWT Bearer access tokens are stored strictly in React memory (never persisted in `localStorage` or `sessionStorage`).

---

## Tech Stack

| Layer | Technologies Used |
| --- | --- |
| **Frontend Framework** | React 19, TypeScript 7, Vite 8 |
| **Styling & UI** | Tailwind CSS 4 (`@tailwindcss/vite`), Lucide React Icons |
| **Typography** | Bricolage Grotesque (Display), DM Sans (Body), IBM Plex Mono (Prices & Dates) |
| **Backend (Separate Repo)** | Django 5.1, Django REST Framework 3.15, SimpleJWT, `django-cors-headers`, `django-filter`, PostgreSQL, Gunicorn, WhiteNoise |
| **Local Dev Mock Server** | Optional built-in Express server (`server.ts`) for standalone local UI testing without PostgreSQL |
| **Testing & Quality** | TypeScript (`tsc --noEmit`), Node native test runner (`node:test` via `tsx`) |
| **Cloud Hosting** | **Vercel** (Frontend SPA) + **Render** (Django API) + **Neon Tech** (Serverless PostgreSQL) |

---

## System Architecture & Diagrams

### 1. Deployment Architecture

```mermaid
flowchart LR
    User["User Browser"] -->|"HTTPS (SPA Pages)"| Vercel["Vercel CDN\nFrontend Repo (React + Vite)"]
    Vercel -->|"HTTPS REST API\n(VITE_API_BASE_URL + JWT Bearer)"| Render["Render Web Service\nBackend Repo (Django DRF + Gunicorn)"]
    Render -->|"DATABASE_URL (SSL)"| Postgres["Neon Tech PostgreSQL\nServerless Database"]
```

### 2. Database Entity Relationship Diagram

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
    participant UI as EasyRent Frontend (Vercel)
    participant API as Django DRF API (Render)
    participant DB as PostgreSQL (Render)

    Client->>UI: Choose pickup & return dates
    UI->>UI: validateBookingRequest() live check
    alt Overlap or invalid date range
        UI-->>Client: Show conflict alert & disable submit
    else Valid dates locally
        Client->>UI: Click "Confirm Reservation"
        UI->>API: POST /api/bookings/ (Authorization: Bearer JWT)
        API->>API: Verify JWT & IsClient permission
        API->>DB: BEGIN TX + SELECT vehicle FOR UPDATE
        API->>DB: Check active bookings where start <= end_date AND end >= start_date
        alt Conflict exists
            API-->>UI: 400/409 Validation Error
            UI-->>Client: Display server error banner
        else Dates open
            API->>DB: Compute total_price & INSERT Booking
            API-->>UI: 201 Created (Booking JSON)
            UI-->>Client: Show confirmation & refresh calendar
        end
    end
```

### 4. Role-Based User Journey

```mermaid
flowchart TD
    Home["Home Page (/)"] --> Fleet["Browse Fleet (/fleet)"]
    Fleet --> Detail["Vehicle Detail (/vehicle/:id)"]
    Home --> Auth["Sign In / Register (/auth)"]

    Auth -->|"role = client"| ClientFlow["Client Portal"]
    ClientFlow --> Fleet
    Detail -->|"Conflict-free dates"| Book["POST /api/bookings/"]
    Book --> Bookings["My Bookings (/bookings)"]
    Bookings -->|"Cancel"| FreeDates["Reserved Dates Released"]

    Auth -->|"role = owner"| OwnerFlow["Owner Dashboard (/owner)"]
    OwnerFlow --> Publish["List New Vehicle Modal"]
    OwnerFlow --> ManageCar["Pause / Resume / Remove Vehicle"]
    OwnerFlow --> Incoming["Review & Cancel Incoming Reservations"]
```

---

## Frontend Project Structure (A to Z)

```text
easyrent-frontend/
├── index.html                      # HTML entry, EasyRent meta tags, Google Fonts, SVG favicon
├── package.json                    # Dependencies and build/dev/lint/test scripts
├── package-lock.json               # Deterministic npm lockfile
├── tsconfig.json                   # TypeScript configuration
├── vite.config.ts                  # Vite 8 + React + Tailwind v4 + static asset copy plugin
├── vercel.json                     # Vercel build config & SPA catch-all rewrite rules
├── .env.example                    # Frontend environment variable template
├── .gitignore                      # Ignores /Backend/, node_modules/, dist/, .env*, caches
├── server.ts                       # Optional local mock dev server (for offline frontend work)
│
├── public/
│   └── favicon.svg                 # EasyRent SVG favicon
│
└── src/
    ├── main.tsx                    # React 19 entry point
    ├── App.tsx                     # Root AuthProvider + RentalProvider + AppRouter
    ├── index.css                   # Tailwind v4 theme variables & base styles
    ├── App.css                     # Display font utility
    ├── assets/images/              # Built-in studio vehicle photography presets
    ├── Context/
    │   ├── AuthContext.tsx         # In-memory JWT token & user profile state
    │   └── RentalContext.tsx       # Client-side URL router + fleet/categories/bookings state
    ├── hooks/
    │   ├── useAuth.ts              # Auth context hook
    │   ├── useVehicles.ts          # Vehicle filtering, search, sorting hook
    │   └── useBookings.ts          # Bookings & navigation hooks
    ├── Layouts/
    │   └── MainLayout.tsx          # Header + main container + Footer layout
    ├── routers/
    │   └── AppRouter.tsx           # Route view matcher
    ├── components/
    │   ├── Navbar.tsx              # Responsive desktop/mobile nav with role links
    │   ├── Footer.tsx              # Footer with category shortcuts
    │   ├── CategoryFilter.tsx      # Category filter pills
    │   ├── VehicleCard.tsx         # Vehicle grid card
    │   ├── VehicleImage.tsx        # Image with graceful fallback card
    │   └── AddVehicleModal.tsx     # Owner vehicle creation modal
    ├── pages/
    │   ├── HomePage.tsx            # Hero, KPI strip, categories, featured fleet, role CTAs
    │   ├── BrowseVehiclesPage.tsx  # Filterable, searchable, sortable vehicle catalog
    │   ├── VehicleDetailPage.tsx   # Vehicle specs, reserved calendar & booking module
    │   ├── AuthPage.tsx            # Login / Registration with role picker & demo autofill
    │   ├── OwnerDashboardPage.tsx  # Owner KPIs, fleet CRUD, incoming bookings table
    │   └── ClientBookingsPage.tsx  # Client reservations & instant cancellation
    └── services/
        ├── types.ts                # TypeScript interfaces (User, Vehicle, Booking, Category)
        ├── api.ts                  # Typed HTTP client with DRF error extraction
        ├── bookingRules.ts         # Date validation, overlap check & price calculation
        └── bookingRules.test.ts    # Unit tests for booking rules & image URL safety
```

---

## REST API Contract

All requests go to `VITE_API_BASE_URL` (e.g. `https://easyrent-backend.onrender.com/api`).

| Method | Endpoint | Auth / Role | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health/` | Public | Health check & service metadata |
| `POST` | `/api/auth/register/` | Public | Register `owner` or `client`, returns `{ user, access, refresh }` |
| `POST` | `/api/auth/login/` | Public | Authenticate email/password, returns `{ user, access, refresh }` |
| `POST` | `/api/auth/refresh/` | Public | Refresh JWT access token |
| `GET` | `/api/auth/me/` | Bearer JWT | Get current authenticated user |
| `GET` | `/api/categories/` | Public | List all categories with vehicle counts |
| `GET` | `/api/vehicles/` | Public | List vehicles (`?category=`, `?owner=`, `?search=`, `?sort=`) |
| `GET` | `/api/vehicles/:id/` | Public | Vehicle details + active `booked_dates` |
| `POST` | `/api/vehicles/` | Bearer (`owner`) | Publish new vehicle |
| `PATCH` | `/api/vehicles/:id/` | Bearer (`owner`) | Pause/resume or edit owned vehicle |
| `DELETE` | `/api/vehicles/:id/` | Bearer (`owner`) | Delete owned vehicle |
| `GET` | `/api/bookings/` | Bearer | Client's bookings or Owner's incoming reservations |
| `POST` | `/api/bookings/` | Bearer (`client`) | Create overlap-checked reservation |
| `PATCH` | `/api/bookings/:id/status/` | Bearer | Cancel or confirm reservation |

---

## Demo Credentials

Seeded automatically on the Django backend via `python manage.py seed_easyrent` (and in local mock dev mode):

| Role | Email | Password |
| --- | --- | --- |
| **Car Owner** | `owner@easyrent.app` | `OwnerPass123!` |
| **Client** | `client@easyrent.app` | `ClientPass123!` |

---

## Local Setup Guide

**Prerequisites**: Node.js `>= 20` and `npm`

### 1. Run Frontend Connected to Local Django Backend

```bash
# Install frontend dependencies
npm install

# Configure frontend to talk to local Django server
cp .env.example .env.local
# Edit .env.local and set:
# VITE_API_BASE_URL=http://localhost:8000/api

# Start Vite dev server
npx vite
```

*(See `Backend/README.md` to start the Django + PostgreSQL server on port `8000`.)*

### 2. Run Frontend Standalone (Using Built-In Local Dev Server)

If you want to preview the UI locally without starting PostgreSQL/Django:

```bash
npm install
npm run dev
```

Open **http://localhost:3000**.

---

## Step-by-Step Deployment Guide (Two Separate Repos: Render + Vercel)

### Step 1: Create Two Separate GitHub Repositories

Create two empty repos on GitHub:
1. `easyrent-backend` (for the Django + PostgreSQL backend)
2. `easyrent-frontend` (for this React + Vite frontend)

### Step 2: Push the Backend Repo (`Backend/` folder)

Open a terminal inside the `Backend` folder:

```bash
cd Backend
git add .
git commit -m "Initial EasyRent Django REST Framework backend"
git remote add origin https://github.com/<your-username>/easyrent-backend.git
git push -u origin main
```

### Step 3: Deploy the Backend on **Render**

1. Sign in to **[render.com](https://render.com)** with GitHub.
2. **Create Neon Tech PostgreSQL Database**:
   - Sign in to **[neon.tech](https://neon.tech)** → **New Project** (e.g. `easyrent-db`).
   - Click **Connect** → copy the **Connection string** (starts with `postgresql://neondb_owner:...@ep-...neon.tech/neondb?sslmode=require`).
3. **Create Web Service on Render**:
   - Click **New +** → **Web Service** → Select your `easyrent-backend` repository.
   - Configure settings:
     - **Name**: `easyrent-backend`
     - **Runtime**: `Python 3`
     - **Root Directory**: *(leave blank)*
     - **Build Command**:
       ```bash
       pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py makemigrations --noinput && python manage.py migrate --noinput && python manage.py seed_easyrent
       ```
     - **Start Command**:
       ```bash
       gunicorn rental.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --threads 4
       ```
     - **Health Check Path**: `/api/health/`
   - Add **Environment Variables**:
     - `PYTHON_VERSION` = `3.12.7`
     - `DJANGO_DEBUG` = `False`
     - `DJANGO_SECRET_KEY` = *(strong 50+ char random string)*
     - `DJANGO_ALLOWED_HOSTS` = `easyrent-backend.onrender.com` *(match your actual Render URL)*
     - `DATABASE_URL` = *(paste your Render PostgreSQL Internal Database URL)*
     - `CORS_ALLOWED_ORIGINS` = `http://localhost:5173` *(update with your Vercel URL in Step 6)*
     - `CSRF_TRUSTED_ORIGINS` = `https://easyrent-backend.onrender.com`
4. Click **Create Web Service** and wait until status is **Live**.
5. Verify `https://<your-backend>.onrender.com/api/health/` returns `{"service": "EasyRent REST API", "status": "ok", ...}` and `/api/vehicles/` returns the 6 seeded vehicles.

### Step 4: Push the Frontend Repo (Root folder)

Open a terminal in the project root (`Backend/` is already ignored by root `.gitignore`):

```bash
git add .
git commit -m "Initial EasyRent React + Vite frontend"
git remote add origin https://github.com/<your-username>/easyrent-frontend.git
git push -u origin main
```

### Step 5: Deploy the Frontend on **Vercel**

1. Sign in to **[vercel.com](https://vercel.com)** with GitHub.
2. Click **Add New...** → **Project** → Import your `easyrent-frontend` repository.
3. Verify settings (auto-detected from `vercel.json`):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build:client`
   - **Output Directory**: `dist`
4. Add **Environment Variable**:
   - **Key**: `VITE_API_BASE_URL`
   - **Value**: `https://<your-backend>.onrender.com/api`
5. Click **Deploy** and copy your live Vercel URL (e.g. `https://easyrent-frontend.vercel.app`).

### Step 6: Link Vercel URL in Render CORS

1. Open your Render `easyrent-backend` service → **Environment**.
2. Update `CORS_ALLOWED_ORIGINS` to your live Vercel URL:
   ```text
   https://easyrent-frontend.vercel.app
   ```
3. Click **Save Changes** (Render automatically redeploys).
4. Visit your live Vercel site and test signing in with `owner@easyrent.app` / `OwnerPass123!` or `client@easyrent.app` / `ClientPass123!`.

---

## Environment Variables Reference

| Variable | Platform | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Vercel (Build-time) | Live Django API URL ending in `/api` (e.g. `https://easyrent-backend.onrender.com/api`) |

---

## Scripts & Testing

| Command | Description |
| --- | --- |
| `npm run build:client` | Build production static bundle into `dist/` (used by Vercel) |
| `npm run lint` | TypeScript type-check (`tsc --noEmit`) |
| `npm test` | Run booking validation & URL safety unit tests |
| `npm run dev` | Run local dev server (`tsx server.ts`) |
| `npm run preview` | Preview built `dist/` bundle locally |
| `npm run clean` | Remove `dist/` build directory |
