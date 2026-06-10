# Next — one thing at a time

A tiny, single-task tracker. Instead of an overwhelming to-do list, it shows you **one thing** to do right now. Everything else waits in "Later" until you're ready. Brain-dump tasks as they occur to you, optionally tag them by life thread (Career, Teaching, Build, Consulting, Life), and just work the top of the stack.

State persists to a JSON file on disk, so your list is still there next time.

Lightweight and sits in your agent-assisted project folder, feeds context to your agent, and keeps you focused on one thing at a time.

## Requirements

- [Node.js](https://nodejs.org) (any recent version — no dependencies, no `npm install` needed)

## Run it

From this folder:

```bash
node server.js
```

Then open **http://localhost:4321** in your browser.

To use a different port:

```bash
PORT=8080 node server.js
```

## A memorable URL (optional)

`http://localhost:4321` is forgettable. You can give it a short name like **http://next** instead. Two one-time steps:

**1. Point a hostname at your machine.** Add a line to `/etc/hosts` (needs admin rights):

```bash
echo "127.0.0.1 next" | sudo tee -a /etc/hosts
```

**2. Run on port 80** so you can drop the `:port` entirely. Port 80 is privileged, so it needs `sudo`:

```bash
sudo PORT=80 node server.js
```

Now open **http://next** in your browser. Done.

> Don't want to use `sudo` every time? Keep the hostname but stay on the default port — you'll just type `http://next:4321`, which is still much nicer. Only step 1 is needed for that.

This only affects *your* computer; the name `next` resolves to localhost and isn't visible to anyone else.

## How it works

- **Add** a task with the input box (press Enter or click **Add**). Optionally pick a thread from the dropdown.
- The **Right now** card shows the top task. Work that one.
  - **✓ Done** — completes it and reveals the next.
  - **Not this — next one** — rotates it to the back so a different task comes up.
  - **Push to later** — sends it down the queue.
- **Later** lists everything else. Hover a row to **↑ now** (promote to top) or **✕** (delete).
- **Done** drawer keeps your last 50 completed tasks; **undo** restores one back into the queue.

Everything saves automatically — the `saved` flash confirms each write.

## Files

| File | Purpose |
|------|---------|
| `server.js` | Zero-dependency Node HTTP server: serves the page, the script, and a `/api/state` GET/POST endpoint |
| `next-action-tracker.html` | Page markup and styles (no build step) |
| `next-action-tracker.js` | Client logic — load/save state, render, button handlers |
| `next-action-data.json` | Auto-created on first save; holds your `active` and `done` lists |

## Notes

- Data lives in `next-action-data.json` next to `server.js`. Back it up or edit it directly if you like — it's plain JSON.
- The server is meant for local/personal use (no auth). Don't expose it to the open internet as-is.
