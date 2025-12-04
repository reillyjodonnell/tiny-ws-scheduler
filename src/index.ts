/*
    Usage:

   import { createScheduler } from "tiny-ws-scheduler";

    const ws = new WebSocket("wss://example.com/stream");

    const scheduler = createScheduler({
    targetMs: 6,   // aim for < 6ms of work per frame
    minBatch: 10,
    maxBatch: 2000,
    });

    scheduler
    .handle(ws, (ev) => JSON.parse(ev.data)) // map raw WS → domain message
    .to((batch) => {
        // your world: redux dispatch, custom store, direct setState, whatever
        applyMessagesToState(batch);
    });

*/
export const createScheduler = () => {
  return {
    handle: (ws: WebSocket, mapper: (ev: MessageEvent) => any) => {
      return {
        to: (consumer: (batch: any[]) => void) => {},
      };
    },
  };
};
