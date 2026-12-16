# PrintCraft

A full-stack custom T-shirt marketplace and browser design studio built for Bangladesh — featuring three roles (`customer`, `seller`, `admin`), a live browser garment designer, Cash on Delivery checkout across all 8 divisions, Cloudinary media storage, and **Better Auth** (email/username + password and Google OAuth).

<!-- Optional: uncomment and replace with your deployed Vercel client URL -->

**Live Demo:** https://printcraft-client.vercel.app

---

## Features

### Browser Design Studio (`/design`)

- **Live Garment Canvas:** Pick cotton colours (plain white/black base or dyed colours + custom hex picker) with realistic charcoal fold and collar shading on dark tees.
- **Layered Artwork Controls:** Place stock icons, wordart, or upload your own PNG/JPG graphics; drag inside the print zone, resize, rotate, and reorder layers.
- **Pixel-Accurate `2.5×` Studio Magnifier:** Toggle inspect mode to examine collar stitching, cotton dye, and placed artwork in a side-by-side zoomed preview that automatically hides when the cursor leaves the shirt silhouette.
- **Transparent Server-Verified Pricing:** Plain/dyed base price plus a fixed per-graphic fee, re-validated server-side on checkout.
- **Drafts & Print Snapshots:** Save designs to revisit or reorder later; ordered designs are snapshotted so future edits never alter an active print job.

### Verified Print-Shop Marketplace (`/shops`)

- **Vetted Local Sellers:** Sellers submit a trade licence or ID document for admin review before their storefront goes live.
- **Discovery & Cart:** Browse shops across all 8 divisions of Bangladesh, filter products by division, size, budget, and search query, and check out across multiple shops in one Cash on Delivery (`৳` BDT) order.

### Authentication & Security (Better Auth)

- **Better Auth + MongoDB Adapter:** Email/username login, customer signup, profile & email updates, password change/setup (including setting a password on Google-only accounts), and single-click sign-out of other devices.
- **Google OAuth ("Continue with Google"):** Auto-generates unique usernames for first-time Google users and safely links accounts with matching verified emails.
- **First-Party Cookie Architecture:** Next.js proxies `/api/*` (including `/api/auth/*`) to Express, keeping auth cookies first-party with zero third-party cookie/CORS issues across browsers.
- **Backend Hardening:** Server-side RBAC (`customer`, `seller`, `admin`), live `isActive` & seller-approval checks, locked role fields (`input: false`), CSRF header protection, Helmet security headers, rate limiting, Zod v4 validation, and recursive NoSQL sanitization.

### Role Dashboards

- **Customer (`/customer`):** Order tracking, saved designs, platform ratings, issue reports, and account/security settings.
- **Seller (`/seller`):** Storefront catalog CRUD with Cloudinary image uploads, incoming order management, and shop profile settings.
- **Admin (`/admin`):** Seller approval queue (with uploaded PDF/image licence preview), user moderation with instant session revocation, shop & custom-order management, reports, and ratings overview.

---

## Tech Stack

| Layer              | Technologies                                                                                                                             |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**       | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, daisyUI 5, TanStack React Query v5, React Hook Form, Zod v4, Lucide Icons |
| **Backend**        | Express 5, TypeScript 7 (ESM / NodeNext), Native MongoDB Driver 7, Pino 10, Multer 2.5, Helmet 9, Zod v4                                 |
| **Authentication** | Better Auth (`better-auth`, `@better-auth/mongo-adapter`, `username` plugin, Google OAuth)                                               |
| **Media Storage**  | Cloudinary (production) / local `server/uploads` (development fallback)                                                                  |
| **Testing**        | Vitest 5, Supertest 7                                                                                                                    |
| **Deployment**     | Vercel (two projects from one monorepo: `server` + `client`) & MongoDB Atlas                                                             |

---

## Project Structure

```text
printcraft/
├── client/                     # Next.js 15 App Router web application
│   ├── next.config.ts          # Rewrites /api/* and /uploads/* to API_URL
│   ├── public/                 # Static designer assets (shirt, mask, icons, wordart) & lookbook samples
│   └── src/
│       ├── app/                # 32 App Router routes (storefront, studio, auth, customer/seller/admin dashboards)
│       ├── components/         # Layout, UI primitives, landing motion components, DesignStudio & ShirtStage
│       ├── hooks/              # Better Auth provider (useAuth), cart, meta, debounce hooks
│       ├── lib/                # Better Auth React client, API helper, formatting & Zod schemas
│       └── middleware.ts       # Edge optimistic route guard for protected dashboards
├── server/                     # Express 5 + TypeScript 7 REST API (native MongoDB 7, no Mongoose)
│   ├── api/index.ts            # Vercel serverless entry point
│   ├── vercel.json             # Rewrites all routes to /api
│   ├── src/
│   │   ├── config/env.ts       # Zod-validated environment configuration
│   │   ├── db/                 # connection.ts, collections.ts, indexes.ts, transaction.ts
│   │   ├── lib/auth.ts         # Better Auth instance, plugins, and lifecycle hooks
│   │   ├── middlewares/        # Auth, RBAC, CSRF guard, rate limiting, NoSQL sanitizer, error handler
│   │   ├── models/             # Pure TypeScript document interfaces (User, Product, Design, Cart, Order, Rating, Report)
│   │   ├── routes/             # REST endpoints
│   │   ├── controllers/        # Express 5 async HTTP handlers
│   │   ├── services/           # Business logic, pricing, Cloudinary/local storage
│   │   └── scripts/            # seed-admin.ts, sync-indexes.ts
│   └── tests/                  # Vitest 5 + Supertest 7 unit, HTTP, and E2E suites
└── README.md
```

---

## Local Development Setup

### Prerequisites

- **Node.js 20+**
- **MongoDB** (local install or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- _(Optional)_ **Cloudinary** account for cloud uploads (local disk `server/uploads/` is used automatically if omitted in dev)
- _(Optional)_ **Google Cloud OAuth 2.0** credentials for "Continue with Google"

### 1. Clone & install dependencies

```bash
git clone https://github.com/<your-username>/printcraft.git
cd printcraft
```

### 2. Configure & start the Backend (`server/`)

```bash
cd server
cp .env.example .env
npm install
```

Fill in `server/.env` (generate a secure 32+ character `BETTER_AUTH_SECRET` with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`), then seed your admin user and start the API:

```bash
npm run seed:admin   # Creates the admin user from ADMIN_* variables in server/.env
npm run dev          # Starts API at http://localhost:5000 (health check: /api/health)
```

### 3. Configure & start the Frontend (`client/`)

Open a second terminal:

```bash
cd client
cp .env.example .env.local   # Default: API_URL=http://localhost:5000
npm install
npm run dev                  # Starts web app at http://localhost:3000
```

Visit `http://localhost:3000`. You can log in as the admin using `ADMIN_USERNAME` (or `ADMIN_EMAIL`) and `ADMIN_PASSWORD` from `server/.env`.

---

## Environment Variables

### Backend (`server/.env`)

| Variable                                            | Required      | Description                                                                          |
| --------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------ |
| `NODE_ENV`                                          | Yes           | `development` locally, `production` on Vercel                                        |
| `PORT`                                              | Local only    | Express port locally (default `5000`; omit on Vercel)                                |
| `MONGODB_URI`                                       | Yes           | MongoDB connection URI including DB name (e.g. `.../printcraft`)                     |
| `BETTER_AUTH_SECRET`                                | Yes           | Random 32+ char secret for signing sessions & OAuth state                            |
| `BETTER_AUTH_URL`                                   | Yes           | Public **frontend** URL (`http://localhost:3000` locally, or your client Vercel URL) |
| `CLIENT_URL`                                        | Yes           | Allowed frontend origin(s), comma-separated (`http://localhost:3000`)                |
| `CLOUDINARY_URL`                                    | In production | `cloudinary://<API_KEY>:<API_SECRET>@<CLOUD_NAME>`                                   |
| `GOOGLE_CLIENT_ID`                                  | Optional      | Google OAuth 2.0 Client ID (pair with `GOOGLE_CLIENT_SECRET`)                        |
| `GOOGLE_CLIENT_SECRET`                              | Optional      | Google OAuth 2.0 Client Secret                                                       |
| `SESSION_EXPIRES_IN_DAYS`                           | Optional      | Session lifetime in days (default `7`)                                               |
| `TRUST_PROXY`                                       | Optional      | Proxy hops to trust (default `1`)                                                    |
| `MAX_UPLOAD_MB`                                     | Optional      | Max upload size in MB, capped at `4.4` for Vercel (default `4`)                      |
| `LOG_LEVEL`                                         | Optional      | Pino log level (default `info`)                                                      |
| `ADMIN_USERNAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seeding only  | Used only by `npm run seed:admin` (do not add to Vercel runtime env)                 |

### Frontend (`client/.env.local`)

| Variable  | Required | Description                                                                                                          |
| --------- | -------- | -------------------------------------------------------------------------------------------------------------------- |
| `API_URL` | Yes      | Base URL of the Express server (`http://localhost:5000` locally, or your server Vercel URL without a trailing slash) |

---

## Setting Up Google OAuth

1. In [Google Cloud Console](https://console.cloud.google.com/), configure your **OAuth consent screen** and create an **OAuth 2.0 Client ID** (_Web application_).
2. Add **Authorized JavaScript origins**:
   - `http://localhost:3000`
   - `https://<your-client>.vercel.app` _(production)_
3. Add **Authorized redirect URIs**:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://<your-client>.vercel.app/api/auth/callback/google` _(production)_
4. Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `server/.env` (and your Vercel `server` project) and restart/redeploy.

---

## Deploying to Vercel

PrintCraft deploys as **two Vercel projects from this single repository**:

### 1. External Prep

- **MongoDB Atlas → Network Access:** Add `0.0.0.0/0` (_Allow Access from Anywhere_).
- **Cloudinary → Settings → Security:** Enable **"Allow delivery of PDF and ZIP files"** so admins can open uploaded seller trade-licence PDFs.

### 2. Deploy `server` (Project 1)

1. Import the repo on Vercel → **Root Directory:** `server` → **Application Preset:** `Other`.
2. In **Build and Deployment**, override **Build Command** to:
   ```bash
   mkdir -p public && printf "User-agent: *\nDisallow: /\n" > public/robots.txt
   ```
3. Add the production environment variables (`NODE_ENV=production`, `MONGODB_URI`, `BETTER_AUTH_SECRET`, `CLOUDINARY_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `TRUST_PROXY=1`, `SESSION_EXPIRES_IN_DAYS=7`, `MAX_UPLOAD_MB=4`, `LOG_LEVEL=info`, plus temporary `CLIENT_URL` & `BETTER_AUTH_URL`).
4. Deploy and verify `https://<your-server>.vercel.app/api/health` returns `"success": true`.

### 3. Deploy `client` (Project 2)

1. Import the **same** repo on Vercel → **Root Directory:** `client` → **Application Preset:** `Next.js`.
2. Add one environment variable:
   - `API_URL=https://<your-server>.vercel.app` _(no trailing slash)_
3. Deploy and copy your live frontend URL.

### 4. Wire Final URLs

1. Update `CLIENT_URL` and `BETTER_AUTH_URL` on the **`server`** Vercel project to your live **`client`** URL (no trailing slash), then **Redeploy** `server`.
2. Add the live client URL and callback URI to Google Cloud Console (see Google OAuth section above).

---

## Scripts & Testing

### Backend (`server/`)

```bash
npm run dev         # Start development server with hot reload
npm run typecheck   # TypeScript type check
npm run build       # Compile TypeScript to dist/
npm test            # Run unit & HTTP tests (Vitest + Supertest)
npm run seed:admin  # Create/sync admin user in MongoDB
npm run db:indexes  # Ensure MongoDB indexes
```

### Frontend (`client/`)

```bash
npm run dev         # Start Next.js dev server
npm run typecheck   # TypeScript type check
npm run build       # Production build
npm start           # Start production server
```
