# LobbyLoop

A modern, minimalist, mobile-first **Progressive Web App (PWA)** for zero-signup party and strategy mini-games.

Play instantly with an auto-generated guest name (e.g., `SwiftFox`) in **Single Player (vs. Bot)**, **Pass & Play (Same Device)**, or **Room Multiplayer** via a 4-character invite code (`/?room=K7M2`).

---

## Monorepo Structure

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

Open `http://localhost:5173` in your browser. To test Room Multiplayer locally, open a second browser window or incognito tab and join with the 4-character code or `/?room=CODE` invite link.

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
2. Set **Root Directory** to `server`.
3. Set **Build Command** to `npm install && npm run build`.
4. Set **Start Command** to `npm start`.
5. Add Environment Variables:
   - `CLIENT_URL`: Your Vercel production URL (e.g., `https://lobbyloop.vercel.app`). You can pass a comma-separated list for preview URLs too.
   - (`PORT` is automatically injected by Render.)
6. Note on Render Free Tier: Free instances spin down after inactivity. LobbyLoop's client automatically shows a friendly **"Waking up game server..."** banner while Socket.IO establishes the initial connection.

### 2. Deploy `/client` on Vercel

1. Import this repository in [Vercel](https://vercel.com).
2. Set **Root Directory** to `client`.
3. Framework Preset: **Vite** (build command `npm run build`, output directory `dist`).
4. Add Environment Variable:
   - `VITE_SERVER_URL`: Your Render Web Service URL (e.g., `https://lobbyloop-server.onrender.com`).
5. Deploy! The app is installable as a PWA on iOS, Android, and desktop.

---

## Adding a New Game

1. Create `client/src/games/<game-id>/` implementing `GameModule` (`rules.ts`, `bot.ts` if supporting solo, `Board.tsx`, `Art.tsx`, `index.ts`) and register it in `client/src/games/registry.ts`.
2. Mirror the pure `createInitialState`, `applyMove`, and `evaluateOutcome` rules in `server/src/games/<game-id>/rules.ts` and register it in `server/src/games/registry.ts`.
