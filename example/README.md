# Example: WebSocket Flood Demo

This example consists of a Bun-based WebSocket server that emits a constant burst of messages and a React + Vite client that eagerly pushes every message into component state. The goal is to give you a playground for experimenting with cooperative scheduling strategies later on.

## Layout

```
example/
  server/        # Bun WebSocket server (no extra deps)
  client/        # Vite + React client (TypeScript)
```

## 1. Start the flood server

Requires [Bun](https://bun.sh).

```sh
bun run example/server/index.ts
```

Environment knobs:
- `PORT` (default `3001`)
- `BURST_SIZE` (messages per interval, default `5`)
- `INTERVAL_MS` (interval between bursts, default `10`)

## 2. Run the Vite client

From `example/client` install deps (npm, pnpm, or bun).

```sh
cd example/client
bun install    # or: npm install
bun run dev    # or: npm run dev
```

Visit `http://localhost:5173` and watch the dashboard attempt to render every update. Open the console to inspect render counts and evaluate future scheduler ideas. Override the target WebSocket URL with `VITE_WS_URL` when needed.
