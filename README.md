# 🎄 Christmas Party Dashboard

A festive TV/laptop dashboard for running in-person party games. It's built with React, Vite, Tailwind and Supabase.

- **Live emote background**: checked-in guests' photos float around the screen.
- **Guest check-in**: take a photo with the camera (or upload a file), enter a name, and the guest's profile appears.
- **Games & scoring**: editable game list (starts with placeholder slots), solo or **random duos** mode, and linear scoring (N units → N, N-1 … 1 points).
- **Round results**: the winner is highlighted with a random reward, and the last place (player or duo) gets a random dare.
- **Live leaderboard**: cumulative totals with photos.
- **Reset (PIN `0000`)**: reset scores only, or wipe everything for a new party.

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
   This creates the tables, seeds placeholder games/rewards/dares, enables Realtime, and creates the public `player-photos` storage bucket.
3. Go to **Project Settings → API** and copy the **Project URL** and the **anon public** key.

## 2. Run locally

```bash
cp .env.example .env.local   # then fill in the two values
npm install
npm run dev
```

Camera access needs `localhost` or HTTPS, so it works locally and on Vercel.

## 3. Deploy to Vercel from GitHub

1. Push this folder to a GitHub repository.
2. In Vercel, click **Add New → Project** and import the repo. The **Vite** preset is detected automatically (build: `npm run build`, output: `dist`).
3. Add these **Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Click **Deploy**. If you change env vars later, redeploy so they get picked up.

## Running the party

1. **Lobby**: click **📸 Check in guest** for each arrival. Hover over a card and click ✕ to remove a mistake.
2. Click **🎮 Start the games** (you need at least 2 guests).
3. Pick a game. For **Duos** games, click **🎲 Randomize duos** (with an odd number of players, one team becomes a trio).
4. Tap players/teams in finishing order (1st first) and click **✅ Finish round**. The results screen shows the winner's reward and the loser's dare.
5. Use **⚙️ Games & Lists** at any time to rename, add or remove games, switch a game between solo and duos, or edit rewards and dares.
6. **🔄 Reset** → code `0000` → *Reset scores only* or *New party*.

Because everything syncs through Supabase Realtime, you can check guests in on a phone while the TV shows the dashboard.

> **Security note:** This app is meant for a single private party. The anon key has full read/write access to these tables and the photo bucket, and the `0000` PIN is checked in the browser. Use a dedicated Supabase project for it.

## Project structure

```
supabase/schema.sql          Database + storage setup (run once)
src/App.tsx                  Layout, phase switching, modals
src/hooks/usePartyData.ts    Data loading + realtime subscription
src/lib/api.ts               All Supabase mutations
src/lib/scoring.ts           Linear points, random duos, leaderboard
src/components/              UI (EmoteBackground, CheckInModal, Lobby, GameBoard,
                             RoundResults, Leaderboard, SettingsModal, ResetModal)
```
