# Empty Miles Marketplace

**A full-stack freight logistics marketplace connecting shippers with carriers that have available truck capacity.**

[Live website](https://empty-miles-marketplace.vercel.app)

Empty Miles Marketplace helps reduce unused truck capacity by allowing shippers to publish freight requirements and carriers to list upcoming journeys with available space. The platform evaluates potential matches using heavy-goods-vehicle road routing, cargo compatibility, capacity, detour allowances, and pickup/delivery time windows.

> **Project status:** College-project MVP. Freight prices and CO₂ impacts are modeled estimates, not verified commercial quotations or measured emissions. Deployment availability and individual authentication flows should be verified before a live demonstration.

## Features

### Shipper workspace
- Register and sign in with role-based authentication.
- Create, edit, publish, and manage shipment listings.
- Search Indian cities, localities, and industrial areas and select precise pickup/delivery coordinates on a map.
- Discover eligible trucks using road-aware matching and scored recommendations.
- Review estimated freight prices and modeled CO₂ impacts.
- Submit booking requests, follow booking status changes, and view notifications.
- Track account-specific shipment, booking, and analytics metrics.

### Carrier workspace
- Register and manage trucks and their equipment/capacity.
- Publish and edit empty-leg journeys, including nationwide origins and destinations.
- Define availability, accepted cargo types, capacity, and maximum detour.
- Review and respond to booking requests.
- Track journey and booking activity using real operational data.

### Administrator workspace
- View platform-level operational information.
- Moderate users with role-restricted actions and audit history.
- Generate administrative reports and CSV exports.

### Matching and booking engine
- Calculates original and shipment-inclusive HGV routes through HeiGIT OpenRouteService.
- Verifies cargo type, required equipment, available weight/volume, route direction, detour, and time-window feasibility.
- Ranks eligible candidates using route fit, timing, capacity utilization, and modeled price advantage.
- Provides modeled emissions comparisons for eligible matches.
- Uses signed booking offers, state transitions, event history, participant authorization, and concurrency safeguards.
- Evaluates a bounded candidate set to limit routing API usage; results are not guaranteed to be an exhaustive nationwide search.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router |
| Maps | React Leaflet, Leaflet, OpenStreetMap |
| Backend | Node.js, Express.js, TypeScript, Zod |
| Database | PostgreSQL, PostGIS, Prisma 7, `@prisma/adapter-pg` |
| Authentication | JWT, role-based authorization, Google sign-in integration |
| Routing and places | HeiGIT OpenRouteService (HGV directions and location search) |
| Deployment | Vercel (frontend), Render (backend), Neon PostgreSQL (database) |

## Architecture

```text
Browser
   |
   v
Vercel — React/Vite frontend
   |  /api/v1/* requests (rewrite)
   v
Render — Express REST API
   |                     \
   v                      v
Neon PostgreSQL        HeiGIT OpenRouteService
 + PostGIS              (routing / geocoding)
```

The public demo routes (`/demo/*`) are illustrative. Authenticated application routes (`/app/*`) use backend APIs and persisted records.

## Project structure

```text
empty-miles-marketplace/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── src/
│   │   ├── app.ts
│   │   ├── server.ts
│   │   ├── database/
│   │   ├── middleware/
│   │   └── modules/
│   ├── tests/
│   └── prisma.config.ts
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── types/
│   └── vercel.json
└── README.md
```

## Local development

### Prerequisites
- Node.js and npm compatible with the project lockfiles
- PostgreSQL with PostGIS enabled
- A HeiGIT/OpenRouteService API key
- Google OAuth Web Client ID if Google sign-in is enabled

### 1. Clone and install

```bash
git clone <YOUR_REPOSITORY_URL>
cd empty-miles-marketplace

cd backend
npm ci
cd ../frontend
npm ci
```

Replace `<YOUR_REPOSITORY_URL>` with the repository's actual HTTPS URL.

### 2. Configure the backend

Create `backend/.env` locally and set the values required by the backend:

```dotenv
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/YOUR_LOCAL_DATABASE
FRONTEND_URL=http://localhost:5173
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
BOOKING_OFFER_SECRET=YOUR_DIFFERENT_LONG_RANDOM_SECRET
GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID
ORS_API_KEY=YOUR_HEIGIT_API_KEY
```

These are placeholders, not usable credentials. Check the backend configuration for any additional required variables. **Never commit `.env` or paste real secrets into documentation.**

### 3. Prepare the database

Connect PostgreSQL to the intended local database, then enable PostGIS:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

Apply the existing migrations and generate the Prisma client:

```bash
cd backend
npx prisma migrate deploy
npx prisma generate
```

Prisma 7 reads its migration connection from `backend/prisma.config.ts`. Verify its configured target before running migration commands. Never run a production reset or `db push` against a database containing important data.

### 4. Start the application

Terminal 1 — backend:

```bash
cd backend
npm run dev
```

Terminal 2 — frontend:

```bash
cd frontend
npm run dev
```

Local defaults:
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/v1`
- API health: `http://localhost:5000/api/v1/health`

## Deployment

The deployment uses:
- **Neon:** PostgreSQL database named `empty_miles` with PostGIS enabled.
- **Render:** Node.js Web Service running the compiled Express backend.
- **Vercel:** Vite static frontend, with `/api/*` requests forwarded to Render.

### Database
1. Create/select the Neon database `empty_miles`.
2. Enable PostGIS in that database.
3. Use a **direct** Neon connection for controlled Prisma migrations.
4. Use the **pooled** Neon connection for the running backend where supported by the Prisma adapter.
5. Verify the migration history and tables before making the app public.

### Backend (Render)
- Root directory: `backend`
- Build command: `npm ci --include=dev && npx prisma generate && npm run build`
- Start command: `node dist/server.js` **if this is the compiled output path**
- Health check: `/api/v1/health`
- Environment: `DATABASE_URL` (Neon pooled), `NODE_ENV`, `ORS_API_KEY`, `FRONTEND_URL`, `JWT_SECRET`, `BOOKING_OFFER_SECRET`, and `GOOGLE_CLIENT_ID`, plus any other variables required by the actual backend configuration.

Render's free instance may sleep after inactivity, increasing the first API response time.

### Frontend (Vercel)
- Import the repository's **frontend** as a single Vite project.
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Ensure `frontend/vercel.json` proxies `/api/:path*` to the deployed Render service **while preserving the API path**, and rewrites other paths to `/index.html` for React Router.
- If required by the frontend, configure the public Google OAuth client ID using the exact `VITE_` variable name referenced in source code.
- Add the production Vercel origin to the Google OAuth Web Client's authorized JavaScript origins.

Backend secrets and Neon database credentials must **never** be placed in Vercel client-side variables.

## Testing

Backend:

```bash
cd backend
npx prisma validate
npx prisma generate
npm run typecheck
npm run build
```

Frontend:

```bash
cd frontend
npm run build
```

Integration tests (requires a running **test** backend and configured test-account environment variables):

```bash
cd backend
node --test --test-concurrency=1 tests/step28.integration.test.mjs
```

Do not run integration tests that create or mutate records against your live production database without a deliberate test plan.

## Security and important limitations

- Role-based API permissions, ownership checks, input validation, and rate limits protect authenticated workflows.
- Booking operations use state validation and concurrency safeguards.
- Google authentication requires matching client IDs and authorized production origins.
- Location data comes from geocoding results or user-selected map points; a coordinate is **not** proof of a verified warehouse entrance or HGV access.
- Road routes depend on provider availability, coverage, limits, and vehicle-profile assumptions.
- Freight prices and environmental comparisons are illustrative estimates; the platform does not process live payments or independently verify emissions.
- No real-time GPS fleet tracking is claimed.
- Free hosting tiers may have sleep delays, limits, and changing service terms.

## License

This is an educational project. No license has been declared in this repository README; add a `LICENSE` file if you intend to distribute the code under an open-source license.
