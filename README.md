# CampusNav — Smart Campus Navigation

A full-stack web app for navigating a university campus: interactive map, location & resource browsing, favorites, study-space (library/lab) booking, and a canteen food-ordering system. Built for **Saveetha School of Engineering, Chennai**.

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 19, TypeScript, TanStack Start (Router + Server Functions), Vite 7 |
| Styling | Tailwind CSS v4, shadcn/ui, Radix primitives |
| State / Data | TanStack Query |
| Backend | Supabase (Postgres, Auth, Row-Level Security) |
| Validation | Zod |
| Maps | Google Maps directions deep-links + geolocation |

---

## Features

- **Authentication** — Email/password + Google OAuth (secure JWT sessions)
- **Interactive Campus Map** — 9+ buildings of Saveetha campus with real coordinates
- **Location Details** — Each building with description, photos, amenities + "Get Directions" via Google Maps
- **Favorites** — Save frequently visited locations for quick access
- **Study-Space Booking** — Book library pods, computer labs, and reading rooms with conflict-free scheduling
- **Canteen Ordering** — Browse cafeteria menus, add to cart, place orders, and track status
- **Personal Dashboard** — View upcoming bookings, order history, and saved favorites

---

## VS Code Setup Guide (Step-by-Step)

### 1. Prerequisites

- [Node.js](https://nodejs.org/) ≥ 20 (or [Bun](https://bun.sh) ≥ 1.1)
- [VS Code](https://code.visualstudio.com/)
- A free [Supabase](https://supabase.com) account

### 2. Open Project in VS Code

```bash
# Extract the ZIP, then:
cd campusnav
# Or open directly:
# code .
```

> Recommended extensions will be suggested automatically (Tailwind, ESLint, Prettier).

### 3. Install Dependencies

Using **Bun** (fastest):
```bash
bun install
```

Using **npm**:
```bash
npm install
```

### 4. Create Your Supabase Project

1. Go to [supabase.com](https://supabase.com) → New Project
2. Give it a name (e.g., `campusnav`)
3. Note down your **Project Reference** (found in URL: `https://supabase.com/dashboard/project/XXXXXX`)
4. Go to **Project Settings → API** and copy:
   - `URL` (e.g., `https://xxxxxx.supabase.co`)
   - `anon/public` key

### 5. Set Environment Variables

Create a file named **`.env`** in the project root (same folder as `package.json`):

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
VITE_SUPABASE_PROJECT_ID=your-project-ref

SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-anon-key
```

> Replace `YOUR-PROJECT-REF` and keys with your actual Supabase values.

### 6. Setup the Database

All tables and seed data are in `supabase/migrations/`.

**Option A — Supabase CLI (Recommended)**

```bash
# Install CLI if not already
npm install -g supabase

# Link to your project
supabase link --project-ref YOUR-PROJECT-REF

# Push all migrations
supabase db push
```

**Option B — Manual (via Dashboard)**

1. Open your Supabase Dashboard → SQL Editor
2. Copy-paste and run each `.sql` file from `supabase/migrations/` in order (by date)
3. This creates all tables, RLS policies, triggers, and seed data

### 7. Configure Authentication

In your **Supabase Dashboard → Authentication**:

1. **URL Configuration**:
   - Site URL: `http://localhost:8080`
   - Redirect URLs: `http://localhost:8080`

2. **Email Template** (optional for dev):
   - You can disable "Confirm email" for faster testing:
     - Go to **Authentication → Providers → Email**
     - Toggle off "Confirm email"

3. **Google OAuth** (optional):
   - Go to **Authentication → Providers → Google**
   - Enable it and add your Google OAuth credentials

### 8. Run the App

```bash
# Using Bun
bun run dev

# Using npm
npm run dev
```

Open the URL shown in terminal (typically **`http://localhost:8080`**).

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `bun run dev` / `npm run dev` | Start development server |
| `bun run build` / `npm run build` | Build for production |
| `bun run start` / `npm run start` | Start production server |
| `bun run lint` / `npm run lint` | Run ESLint |

---

## Project Structure

```
campusnav/
├── src/
│   ├── routes/                    # File-based routing (TanStack Start)
│   │   ├── __root.tsx             # App shell with providers
│   │   ├── index.tsx              # Landing / hero page
│   │   ├── login.tsx              # Auth page (login/signup)
│   │   ├── _app.tsx               # Auth-protected layout (sidebar + nav)
│   │   ├── _app.dashboard.tsx     # Personal dashboard
│   │   ├── _app.map.tsx           # Interactive campus map
│   │   ├── _app.locations.tsx     # List all campus locations
│   │   ├── _app.locations.$id.tsx # Location detail + Google Maps directions
│   │   ├── _app.favorites.tsx     # Saved favorite locations
│   │   ├── _app.bookings.tsx      # My bookings overview
│   │   ├── _app.study.tsx         # Library + lab booking interface
│   │   └── _app.canteen.tsx       # Canteen food ordering
│   ├── lib/
│   │   └── campus.functions.ts    # All server functions (database RPC)
│   ├── integrations/supabase/     # Auto-generated clients + types
│   ├── hooks/
│   │   └── use-auth.tsx           # Auth state management
│   └── components/ui/             # shadcn/ui components
├── supabase/
│   └── migrations/                # SQL schema + seed data
├── .vscode/                       # VS Code settings & extensions
├── .env                           # Environment variables (you create this)
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## Database Schema Overview

| Table | Purpose |
|-------|---------|
| `profiles` | User profiles (auto-created on signup via trigger) |
| `locations` | Campus buildings (seeded with Saveetha data) |
| `resources` | Bookable rooms/pods/workstations |
| `bookings` | User reservations with overlap detection |
| `favorites` | User's saved locations |
| `menu_items` | Canteen food items per cafeteria |
| `orders` | Food orders placed by users |
| `order_items` | Individual items within each order |

All tables have **Row Level Security (RLS)** enabled — users can only access their own data.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| "Unauthorized" on API calls | Make sure you're signed in. Check `.env` has correct Supabase keys. |
| Blank white screen / SSR error | Verify Supabase env vars are set. Restart the dev server. |
| "Time slot already booked" | Expected — the app prevents double-booking the same resource. |
| Database connection errors | Ensure migrations were applied (Step 6). Check Supabase project is active. |
| Build fails with import errors | Run `bun install` / `npm install` to ensure all packages are present. |

---

## License

MIT — free for academic and personal use.

---

## Author

Built for **Saveetha School of Engineering, Chennai** as a smart campus navigation and services platform.
