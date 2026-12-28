# 🎄 Snowglobe Butler

A personal agent that lives on a Fly.io **Sprite** — wearing, with pride, the ugliest sweater in the snow globe.

- **Persistent memory**: tasks & notes live on the Sprite's disk; it sleeps when nobody's home and wakes remembering everything.
- **GitHub via a Sprites connector**: the butler discovers the connector through the gateway (`GET <gateway>/list`), then reads your repos / open issues / PRs through `gateway_base_url`. **No GitHub token ever enters the Sprite.**
- **Daily brief**: open tasks + stale PRs/issues (3+ days) in one message.
- Zero dependencies. Node 18+ standard library only.

## Run locally (demo mode)
```bash
node server.js   # http://localhost:8080
```
Without a Sprite gateway it shows clearly-labeled demo GitHub data.

## Run on a Sprite (live mode)
1. Create a Fly.io account (free plan covers Hack-mas compute; no card for the $1 trial credit — watch usage so it stays free).
2. Install flyctl, log in, create a Sprite: `fly sprites create -o <org> snowglobe-butler`
3. In the Fly dashboard → your org → **Connectors** → Add connection → **GitHub** (OAuth), then grant access to this Sprite (label / name-prefix / allow-all). Deny-by-default: no grant, no access.
4. Copy this folder into the Sprite, run `node server.js`, open the Sprite's HTTPS URL.
5. The page badge should flip to "🟢 Live: GitHub via Sprites connector gateway."

Gateway URLs: Sprites 2 `http://sprite.internal/v1/gateway`, Sprites 1 `https://api.sprites.dev/v1/gateway`. Override with `SPRITES_GATEWAY`.

## Commands
`brief` · `add task: …` · `done: …` · `tasks` · `note: …` · `notes` · `help`

MIT licensed. Built during Hack-mas 2026 (Dec 26 – Jan 1).
