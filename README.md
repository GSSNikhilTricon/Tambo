# Tambola (Housie) — Browser Game

A live, multiplayer Tambola game. One host draws numbers on a shared board;
players open a link on their own phones/laptops, pick one of 6 randomly
generated tickets, cross numbers as they're called, and claim prizes.

- **Host** view: `yourapp.com/host` — the number board, draw button, last 5
  numbers, and the prize/winners list.
- **Player** view: `yourapp.com/` — name entry, ticket picker, then the
  player's own ticket with claim buttons.

No database — game state lives in the server's memory for the duration of
one game session (restarting the server starts a fresh game).

## Prizes supported

Early Five, Top Line, Middle Line, Bottom Line, Four Corners, Full House.
Each prize can only be won once — first valid claim takes it.

---

## 1. Run it locally first

You'll need **Node.js 18+** installed (`node -v` to check).

```bash
# from the project root
npm run install-all

# terminal 1 — start the server
npm run dev:server

# terminal 2 — start the client dev server (hot reload)
npm run dev:client
```

Open the client dev URL Vite prints (usually `http://localhost:5173`) for
the player view, and `http://localhost:5173/host` for the host view.

The default host passcode is `tambola123` — change it by setting the
`HOST_PASSCODE` environment variable (see below) before you actually run
your event.

To test the *production* build locally (client built + served by the same
Express server, exactly like it'll run on Railway):

```bash
npm run build
npm start
```

Then visit `http://localhost:3000` (player) and `http://localhost:3000/host`
(host).

---

## 2. Deploy to Railway (so players can join over the internet)

1. **Create a GitHub repo** and push this project to it:
   ```bash
   cd tambola-game
   git init
   git add .
   git commit -m "Tambola game"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

2. **Sign up at [railway.app](https://railway.app)** (free tier is enough)
   and connect your GitHub account.

3. **New Project → Deploy from GitHub repo** → pick this repo. Railway will
   detect it's a Node app automatically (via Nixpacks) and use the `build`
   and `start` scripts already defined in the root `package.json` — no extra
   config needed.

4. **Set environment variables** (Railway dashboard → your service →
   Variables):
   - `HOST_PASSCODE` — set this to something only you know. This is what
     gates the `/host` page so random visitors can't take over drawing
     numbers.

5. Once deployed, Railway gives you a public URL like
   `https://your-app.up.railway.app`. Share that link with players, and use
   `https://your-app.up.railway.app/host` yourself to run the board.

Railway supports WebSockets and long-running Node processes out of the box,
so Socket.io (which this app relies on for live updates) works without any
special configuration.

---

## 3. Running the game

1. Open `/host` yourself, enter the passcode.
2. Share the base link (no `/host`) with players. Each of them enters their
   name and picks 1 of 6 generated tickets.
3. Click **Draw number** on the host screen as you go — this instantly
   updates every connected player's view.
4. Players tap called numbers on their ticket to cross them off, and tap a
   **Claim** button when they think they've completed a pattern. Claims are
   validated on the server, so a false claim is simply rejected with a
   message — no honor system needed.
5. Winners appear instantly on the host's Prizes panel and as a banner on
   every player's screen.
6. **Reset game** on the host screen clears everything (called numbers,
   tickets, winners) for a fresh round — every connected player is
   automatically sent back to the join screen.

## Known limitations (fine for personal/casual use)

- Game state is in-memory only: if the server restarts mid-game, the game
  resets. Railway won't restart your service on its own unless it crashes
  or you redeploy.
- No authentication for players — anyone with the link can join under any
  name. The host page is the only one behind a passcode.
- One game at a time — this isn't built for multiple simultaneous
  independent games/rooms.
