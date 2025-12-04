const port = Number(process.env.PORT ?? 3001);
const burstSize = Number(process.env.BURST_SIZE ?? 4);
const intervalMs = Number(process.env.INTERVAL_MS ?? 10);

let globalSequence = 0;

const server = Bun.serve<{ connectedAt: number }>({
  port,
  async fetch(request, server) {
    if (request.headers.get('upgrade') === 'websocket') {
      const success = server.upgrade(request, {
        data: { connectedAt: Date.now() },
      });
      if (!success) {
        return new Response('WebSocket upgrade failed', { status: 400 });
      }
      return new Response(null, { status: 101 });
    }

    return new Response(
      JSON.stringify({
        message: 'WebSocket server is running',
        wsEndpoint: `ws://localhost:${port}`,
        intervalMs,
        burstSize,
      }),
      {
        headers: {
          'content-type': 'application/json; charset=utf-8',
        },
      }
    );
  },
  websocket: {
    open(ws) {
      ws.subscribe('broadcast');
    },
    close(ws) {
      ws.unsubscribe('broadcast');
    },
  },
});

function emitBurst() {
  const timestamp = Date.now();

  for (let i = 0; i < burstSize; i++) {
    const update = {
      sequence: globalSequence++,
      publishedAt: timestamp,
      loadFactor: Math.sin(globalSequence / 32) + Math.random() * 0.05,
      payload: {
        iteration: i,
        cpu: Math.abs(Math.sin(globalSequence / 8)),
        memory: Math.abs(Math.cos(globalSequence / 16)),
      },
    };

    server.publish('broadcast', JSON.stringify(update));
  }
}

const timer = setInterval(emitBurst, intervalMs);

console.log(`⚡ WebSocket flood server on ws://localhost:${port}`);
console.log(
  `   sending ${burstSize} messages every ${intervalMs}ms (≈${
    Math.round(1000 / intervalMs) * burstSize
  } msgs/s)`
);

process.on('SIGTERM', () => {
  clearInterval(timer);
  server.stop();
});
