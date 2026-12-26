# SPAR — Frontend

Real-time, location-verified sparring matchmaking and live-streaming web app with a neo-brutalist street-arcade UI.

- **Live Frontend (Vercel):** https://spar-frontend-tawny.vercel.app
- **Live Backend (Render):** https://spar-yt1e.onrender.com

---

## Features

- **Public Landing Page (`LandingPage.tsx`)** — Explains the 4-step match flow, roles, features, permissions, and FAQ to logged-out visitors immediately without blocking on backend startup.
- **Unified Auth + Offline Demo Mode (`AuthScreen.tsx`)** — Single Sign In / Sign Up screen with JWT persistence (`localStorage`), backend `/health` pill, and an offline sample-data demo preview.
- **Strict 3-Role Identity & Mode Switching (`accountTag` + `activeMode`)** — Separate views and server-enforced permissions for `USER`, `FIGHTER`, and `WATCHER`.
- **10 km Proximity GPS Radar (`RadarMap.tsx`)** — Interactive **MapLibre GL** vector map (OpenFreeMap Dark / Positron toggle) with continuous `navigator.geolocation.watchPosition` tracking (plus low-accuracy Wi-Fi fallback), a pulsing **"YOU"** pin, nearby fighter markers with `distanceKm` badges, ~300–500 m privacy-fuzzed zones, and a live moving assigned Watcher beacon.
- **Real-Time Match Handshake (`MatchFlowModal.tsx`)** — Socket.IO-powered flow: `CHALLENGED` → `AGREED` (mutual private face/name reveal) → `SEARCHING_WATCHER` → `LOCKED` → `LIVE` → `COMPLETED` / `CANCELLED`.
- **Proximity Watcher Dispatch HQ (`WatcherDashboard.tsx`)** — Duty toggle, live GPS heartbeat (`watcher:ping`), 25-second dispatch offer countdown modal, side-by-side private **Match Dossier**, neutral location pin dropper, mandatory **4-item pre-match verification checklist**, and result submission.
- **LiveKit WebRTC Streaming (`MatchLiveStream.tsx`)** — Assigned Watchers broadcast camera and microphone directly from the browser (`canPublish: true`); everyone else joins the **Live Fights** feed with subscribe-only access (`canPublish: false`).
- **Leaderboards, Matches, History & Profile (`SecondaryViews.tsx`, `UserDashboard.tsx`, `CitySidebar.tsx`)** — Searchable public Fighter rankings, active match pipeline, session fight history, and connection/GPS status panel.

---

## Roles & Modes

SPAR separates **permanent identity (`accountTag`)** from **current view mode (`activeMode`)**:

| Role (`accountTag`) | Allowed `activeMode` | What They Can Do | Browser Permissions |
| --- | --- | --- | --- |
| **`USER`** | `USER` only | Watch live fights and view the public Fighter leaderboard (no radar, no challenges, no mode switching). | None |
| **`FIGHTER`** | `FIGHTER` ↔ `USER` | Appear on the 10 km radar, send/accept challenges, track assigned Watcher, toggle to watch-only `USER` mode, and apply to graduate to `WATCHER` once eligible (`MIN_WATCHER_RANK = 5`). | Location (in `FIGHTER` mode) |
| **`WATCHER`** | `WATCHER` ↔ `FIGHTER` ↔ `USER` | Go on duty with GPS, accept/decline 25s proximity dispatches, review Match Dossier, lock meetup pin, complete 4-item check, broadcast live video/audio, submit outcomes, and switch between all 3 modes. | Location, Camera, Microphone (HTTPS / localhost) |

---

## Tech Stack

From [`package.json`](./package.json):

- **UI & Build:** React `^19.3.1`, Vite `^8.4.5`, TypeScript `^7.1.2`
- **Styling:** Tailwind CSS `^4.3.5` (`@tailwindcss/vite`), custom neo-brutalist utilities (`Chakra Petch`, `Space Grotesk`, `Bungee`)
- **Icons:** `lucide-react` `^1.94.0`
- **Maps:** `maplibre-gl` `^6.23.0` (OpenFreeMap vector styles)
- **Real-Time Events:** `socket.io-client` `^4.8.4`
- **Live Video/Audio:** `livekit-client` `^2.26.3`, `@livekit/components-react` `^2.9.26`, `@livekit/components-styles` `^1.2.0`

---

## Project Structure

```text
spar-frontend/
├── index.html                        # Fonts, title, favicon
├── public/                           # Static public assets (favicon.svg)
├── vite.config.ts                    # Vite + React + Tailwind v4 config
├── .env.example                      # Frontend environment template
└── src/
    ├── main.tsx                      # React root mount
    ├── index.css                     # Theme tokens, comic styles, map marker CSS
    ├── vite-env.d.ts                 # Vite env TypeScript declarations
    ├── App.tsx                       # Auth bootstrap, [token]-only Socket.IO, GPS watch, role routing
    ├── components/
    │   ├── LandingPage.tsx           # Public logged-out landing page
    │   ├── AuthScreen.tsx            # Login / Signup (FIGHTER vs USER toggle) + Demo mode
    │   ├── Navbar.tsx                # Role-aware top bar, 3-mode switcher & mobile bottom nav
    │   ├── CitySidebar.tsx           # Desktop City Status counts & top Leaderboard
    │   ├── RadarMap.tsx              # MapLibre GL map, YOU pin, fuzzed pins, Watcher beacon
    │   ├── OpponentCard.tsx          # Public fighter card / mobile bottom sheet + Challenge CTA
    │   ├── MatchFlowModal.tsx        # Incoming challenge & mutual face reveal modal
    │   ├── MatchLiveStream.tsx       # LiveKit WebRTC broadcaster & viewer player
    │   ├── WatcherDashboard.tsx      # Dispatch HQ, 25s offer timer, dossier, 4-check, stream controls
    │   ├── WatcherApplication.tsx    # Rank-gated Fighter -> Watcher application form
    │   ├── UserDashboard.tsx         # Watch-only Live Fights feed & public Leaderboard
    │   └── SecondaryViews.tsx        # MatchesView, LeaderboardView, HistoryView, ProfileView
    ├── data/
    │   ├── avatars.ts                # Offline SVG fighter portraits + resolveAvatarUrl()
    │   └── mockData.ts               # Map style URLs, Brooklyn fallback center, demo data
    ├── lib/
    │   ├── api.ts                    # Typed REST API client + ApiError parser
    │   └── socket.ts                 # Typed Socket.IO client singleton factory
    ├── types/
    │   └── index.ts                  # Shared TypeScript interfaces & MIN_WATCHER_RANK
    └── utils/
        └── formatters.ts             # Rank tiers, weight classes, unit conversions, watcher tiers
```

---

## Getting Started

### Prerequisites
- Node.js 18+ (tested on Node 22)
- Running instance of `spar-backend` (default `http://localhost:5000`), or use **Preview with sample data** on the auth screen

### Installation

```bash
npm install
```

> **Windows PowerShell note:** If `npm.ps1` is blocked by execution policy, use `npm.cmd` instead (e.g., `npm.cmd install`, `npm.cmd run dev`).

### Environment Variables

Copy `.env.example` to `.env` and adjust as needed:

```env
# Backend Express + Socket.IO server URL (defaults to http://localhost:5000)
VITE_API_URL=http://localhost:5000

# Optional custom MapLibre GL style.json URL (defaults to OpenFreeMap dark style)
# VITE_MAP_STYLE_URL=https://tiles.openfreemap.org/styles/dark
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on `http://localhost:5173` |
| `npm run build` | Typecheck (`tsc -b`) and build production bundle to `dist/` |
| `npm run preview` | Preview the production `dist/` build locally |
| `npm run typecheck` | Run TypeScript checks without emitting files |

---

## Backend Integration Reference

### REST Endpoints (`src/lib/api.ts`)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Backend liveness check |
| `POST` | `/api/auth/signup` | Register `FIGHTER` or `USER` account (`WATCHER` rejected) |
| `POST` | `/api/auth/login` | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Restore authenticated user profile |
| `PATCH` | `/api/users/mode` | Switch `activeMode` (enforced server-side by `accountTag`) |
| `GET` | `/api/users/watcher-application` | Fetch Watcher eligibility and application status |
| `POST` | `/api/users/apply-watcher` | Submit rank-gated Watcher application (`FIGHTER` only) |
| `GET` | `/api/users/watcher-settings` | Fetch Watcher config (`WATCHER` only) |
| `GET` | `/api/leaderboard/:city` | Top 50 public `FIGHTER` rankings (supports `global` / `all`) |
| `GET` | `/api/leaderboard/:city/status` | Online fighters, live spars, and dispatched watchers counts |
| `GET` | `/api/matches/live` | Privacy-stripped list of active live-streaming bouts |
| `POST` | `/api/matches/:matchId/stream-token` | Generate LiveKit room JWT (`canPublish: true` only for assigned Watcher on a `LIVE` bout) |

### Socket.IO Events (`src/lib/socket.ts`)

The socket connects with `{ auth: { token } }` and keeps a single persistent connection managed by a `[token]`-only `useEffect` in `App.tsx` (using refs to avoid reconnect loops).

- **Client → Server:** `radar:ping`, `radar:leave`, `match:challenge`, `match:accept`, `match:confirm`, `match:cancel`, `watcher:ping`, `watcher:toggle`, `watcher:leave`, `watcher:accept`, `watcher:decline`, `watcher:set_location`, `watcher:start_match`, `watcher:stream_start`, `watcher:stream_stop`, `watcher:submit_result`
- **Server → Client:** `radar:update`, `match:created`, `match:incoming`, `match:revealed`, `match:searching_watcher`, `match:watcher_assigned`, `match:watcher_unavailable`, `match:locked`, `match:live`, `match:stream_status`, `match:completed`, `match:cancelled`, `match:error`, `watcher:status`, `watcher:dispatch_offer`, `watcher:dispatch_expired`, `watcher:dispatch_declined`, `watcher:location_update`, `watcher:claimed`, `watcher:error`

---

## Deployment Notes (Vercel + Render)

- **Frontend (Vercel):**
  - Build Command: `npm run build`
  - Output Directory: `dist`
  - Set `VITE_API_URL=https://spar-yt1e.onrender.com` (and optionally `VITE_MAP_STYLE_URL`).
  - **MapLibre Worker:** `RadarMap.tsx` explicitly imports `maplibre-gl/dist/maplibre-gl-worker.mjs?url` and calls `setWorkerUrl(...)` so Vite emits the worker into `dist/assets/` for same-origin production loading.
- **Backend (Render) Requirements:**
  - Set `CLIENT_URL=https://spar-frontend-tawny.vercel.app` (also accepts `FRONTEND_URL` / `CORS_ORIGIN`, comma-separated).
  - Set `MONGO_URI`, `JWT_SECRET`, `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET`.
- **HTTPS:** Browser geolocation, camera, and microphone APIs require HTTPS in production (or `http://localhost` in development).

---

## Useful Notes

- **Privacy:** Fighter radar pins apply a ~300–500 m privacy offset; exact coordinates, real names, verified face photos, and pre-match checklists are never exposed in public radar, leaderboard, or live-feed responses.
- **Watcher Rank Gate:** `MIN_WATCHER_RANK` is set to `5` in `src/types/index.ts` (matching `spar-backend`). Because new Fighters currently start at ELO `rank: 1000` in the backend schema, adjust `MIN_WATCHER_RANK` or the starting `rank` when tuning progression.
- **Ephemeral Radar State:** The backend stores active radar pins, online Watchers, and 25s dispatch timers in memory, so restarting the backend clears them temporarily; the frontend sends a 15s heartbeat ping to re-register active Fighters/Watchers automatically.
- **Deep Dive:** See `../LEARNING_GUIDE.md` (in the parent workspace, if present) for architecture diagrams and step-by-step flow walkthroughs.
