# PrintCraft — Full-Stack MERN (Next.js + Express + MongoDB + Better Auth)

A custom T-shirt marketplace with three roles (`customer`, `seller`, `admin`), a browser T-shirt designer, cart + checkout (cash on delivery), seller approval, reports, ratings, and **Better Auth** authentication (email/username + password, profile management, and Google OAuth).

```
printcraft/
├── server/   Express 4 + TypeScript + Mongoose + Better Auth → REST API (deploy as its own Vercel project)
└── client/   Next.js 15 (App Router) + React 19 + Tailwind 4 + daisyUI 5 → web app (its own Vercel project)
```

The browser only ever talks to the **client** origin. `client/next.config.ts` proxies `/api/*` (including `/api/auth/*`) to the server, so Better Auth cookies are always first-party (no CORS/third-party cookie issues in Safari or Firefox).

---

## 1. Run it locally

You need **Node 20+** and a **MongoDB** database (local install or a free MongoDB Atlas cluster).

```bash
# --- 1. Backend API ---
cd server
cp .env.example .env          # set MONGODB_URI, BETTER_AUTH_SECRET, and (optional) Google OAuth keys
npm install
npm run seed:admin            # creates the admin account from ADMIN_* in .env
npm run dev                   # http://localhost:5000 (health check: /api/health)

# --- 2. Frontend Web App (new terminal) ---
cd client
cp .env.example .env.local    # API_URL=http://localhost:5000
npm install
npm run dev                   # http://localhost:3000
```

Log in as the admin using the `ADMIN_USERNAME` (or `ADMIN_EMAIL`) and `ADMIN_PASSWORD` from `server/.env`.
Without `CLOUDINARY_URL`, uploads are saved locally to `server/uploads/` (development only).

---

## 2. Setting up Google OAuth ("Continue with Google")

1. Open [Google Cloud Console](https://console.cloud.google.com/) → create or select a project.
2. Go to **APIs & Services → OAuth consent screen** → configure External app name (`PrintCraft`) and add your email as a test user (while in Testing mode).
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID** → Application type: **Web application**.
4. Add **Authorized JavaScript origins**:
   - Local: `http://localhost:3000`
   - Production: `https://your-printcraft-client.vercel.app`
5. Add **Authorized redirect URIs**:
   - Local: `http://localhost:3000/api/auth/callback/google`
   - Production: `https://your-printcraft-client.vercel.app/api/auth/callback/google`
6. Copy the **Client ID** and **Client Secret** into `server/.env`:
   ```env
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret
   ```
7. Restart the server (`npm run dev`).

---

## 3. Environment variables reference (`server/.env`)

| Variable | Required? | Purpose |
|---|---|---|
| `MONGODB_URI` | Yes | Local MongoDB or MongoDB Atlas connection string (include DB name, e.g. `/printcraft`) |
| `BETTER_AUTH_SECRET` | Yes | 32+ char random secret used by Better Auth to sign cookies and protect OAuth flows |
| `BETTER_AUTH_URL` | Yes | Public URL browsers visit (`http://localhost:3000` locally, or your Vercel client URL) |
| `CLIENT_URL` | Yes | Comma-separated allowed browser origins (`http://localhost:3000`) |
| `GOOGLE_CLIENT_ID` | For Google Login | OAuth 2.0 Client ID from Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | For Google Login | OAuth 2.0 Client Secret from Google Cloud Console |
| `CLOUDINARY_URL` | In production | `cloudinary://<api_key>:<api_secret>@<cloud_name>` (local disk is used in dev) |
| `ADMIN_USERNAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | For seeding | Used only when running `npm run seed:admin` |

Generate `BETTER_AUTH_SECRET` with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

---

## 4. How Better Auth is wired in

* **Server (`server/src/lib/auth.ts`)**: Uses `betterAuth` with `@better-auth/mongo-adapter` (`usePlural: true`, sharing Mongoose's `users` collection), `emailAndPassword`, `username` plugin, Google `socialProviders`, account linking, and database hooks that:
  * Auto-generate a unique username for first-time Google OAuth users
  * Prevent role/status tampering (`role` and `isActive` are locked with `input: false`)
  * Validate profile fields (`phone`, `area`, `address`, `username`) on signup and profile updates
  * Block disabled users and pending/rejected sellers from creating sessions
* **Express mount (`server/src/app.ts`)**: `toNodeHandler(getAuth())` is mounted at `/api/auth/*` **before** `express.json()`.
* **PrintCraft account routes (`server/src/routes/account.routes.ts`)**: `/api/account/me`, `/api/account/register-seller` (multipart trade-licence upload), `/api/account/seller-profile`, and `/api/account/set-password` (for Google-only users who want to add a password later).
* **Client (`client/src/lib/auth-client.ts` & `client/src/hooks/useAuth.tsx`)**: Uses `createAuthClient` from `better-auth/react` with `usernameClient()` and `inferAdditionalFields` for sign-up, sign-in, Google OAuth, profile updates, password changes, and revoking other devices.

---

## 5. Tests

```bash
cd server
npm test                                  # unit + HTTP tests (no database needed)
npm run typecheck
npm run build

# Full end-to-end flow against a real MongoDB (drops the database named in the URI!):
E2E_MONGODB_URI=mongodb://127.0.0.1:27017/printcraft-e2e E2E_STRICT_AGG=1 npm test
```
