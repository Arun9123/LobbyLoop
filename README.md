# LobbyLoop

A modern, minimalist, mobile-first **Progressive Web App (PWA)** for zero-signup party and strategy mini-games.

Play instantly with an auto-generated guest name (e.g., `SwiftFox`) in **Single Player (vs. Bot)**, **Pass & Play (Same Device)**, or **Room Multiplayer** via a 6-character invite code (`/room/K7M2P9`).

---

## Monorepo Structure

- **`/shared`** — Single source of truth for all 25 games' pure rules, data, and types (zero UI/Node dependencies). Bundled directly into `/client` at build time (zero network/cold-start delay!) and compiled to `shared/dist/` for `/server`.
- **`/client`** — React + TypeScript + Vite + Tailwind CSS + `lucide-react` + `vite-plugin-pwa` (deploy on **Vercel**).
- **`/server`** — Node.js + Express + Socket.IO (`polling` + `websocket` transports, deploy on **Render**).

---

## Local Development

### 1. Environment Variables

Copy the example `.env` files:

```bash
# Server
cp server/.env.example server/.env

# Client
cp client/.env.example client/.env
```

`server/.env`:
```env
PORT=3001
CLIENT_URL=http://localhost:5173
```

`client/.env`:
```env
VITE_SERVER_URL=http://localhost:3001
```

### 2. Install & Run

Open two terminals from the repository root:

**Terminal 1 — Realtime Server (`/server`):**
```bash
cd server
npm install
npm run dev
```

**Terminal 2 — Frontend PWA (`/client`):**
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. To test Room Multiplayer locally, open a second browser window or incognito tab and join with the 6-character code or `/room/K7M2P9` invite link.

### 3. Tests & Production Builds

```bash
# Server typecheck, tests & build
cd server
npm run typecheck
npm test
npm run build

# Client typecheck, tests & build
cd ../client
npm run typecheck
npm test
npm run build
```

---

## Deployment

### 1. Deploy `/server` on Render

1. Create a new **Web Service** on [Render](https://render.com) pointing to this repository.
2. Set **Root Directory** to `.` (repository root, so Render can compile `/shared`).
3. Set **Build Command** to `npm --prefix server install && npm --prefix server run build`.
4. Set **Start Command** to `npm --prefix server start`.
5. Add Environment Variables:
   - `CLIENT_URL`: Your Vercel production URL (e.g., `https://lobbyloop.vercel.app`). You can pass a comma-separated list for preview URLs too.
   - (`PORT` is automatically injected by Render.)
6. Note on Render Free Tier: Free instances spin down after inactivity. LobbyLoop's client automatically shows a friendly connecting banner while Socket.IO establishes the initial connection. Solo & Pass-and-Play games run 100% locally in the browser with zero cold-start delay.

### 2. Deploy `/client` on Vercel

1. Import this repository in [Vercel](https://vercel.com).
2. Set **Root Directory** to `.` (repository root, so Vite can bundle `/shared`).
3. Framework Preset: **Vite**
4. Set **Install Command** to `npm --prefix client install`.
5. Set **Build Command** to `npm --prefix client run build`.
6. Set **Output Directory** to `client/dist`.
7. Add Environment Variable:
   - `VITE_SERVER_URL`: Your Render Web Service URL (e.g., `https://lobbyloop-server.onrender.com`).
8. Deploy! The app is installable as a PWA on iOS, Android, and desktop.

---

## Adding a New Game

1. Add pure rules (`createInitialState`, `applyMove`, `evaluateOutcome`, types, and constants) once in `shared/src/games/<game-id>/rules.ts`.
2. Add a 1-line re-export in `client/src/games/<game-id>/rules.ts` along with `Board.tsx`, `Art.tsx`, optional `bot.ts`, and `index.ts`, and register it in `client/src/games/registry.ts`.
3. Add a thin `ServerGameModule` adapter in `server/src/games/<game-id>/rules.ts` (adding `projectStateForPlayer` if the game has hidden information) and register it in `server/src/games/registry.ts`.
