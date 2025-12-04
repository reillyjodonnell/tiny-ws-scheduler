import { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';

const WS_URL = import.meta.env.VITE_WS_URL ?? 'ws://localhost:3001';
const MAX_BUFFER = 250;

type FloodUpdate = {
  sequence: number;
  publishedAt: number;
  loadFactor: number;
  payload: {
    iteration: number;
    cpu: number;
    memory: number;
  };
};

export default function App() {
  const [status, setStatus] = useState<
    'connecting' | 'connected' | 'disconnected' | 'error'
  >('connecting');
  const [buffer, setBuffer] = useState<FloodUpdate[]>([]);
  const [totalMessages, setTotalMessages] = useState(0);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [messagesPerSecond, setMessagesPerSecond] = useState(0);

  const [fps, setFps] = useState(0);
  const rafId = useRef<number | null>(null);

  const frameCounter = useRef(0);
  const renderCounter = useRef(0);
  renderCounter.current += 1;

  useEffect(() => {
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => setStatus('connected');
    ws.onerror = () => setStatus('error');
    ws.onclose = () => setStatus('disconnected');

    ws.onmessage = (event) => {
      const parsed: FloodUpdate = JSON.parse(event.data);
      setTotalMessages((prev) => prev + 1);
      setLatencyMs(Date.now() - parsed.publishedAt);
      frameCounter.current += 1;

      // This eager state update is intentionally heavy to highlight the need for scheduling.
      setBuffer((prev) => {
        if (prev.length >= MAX_BUFFER) {
          const next = prev.slice(prev.length - (MAX_BUFFER - 1));
          next.push(parsed);
          return next;
        }
        return [...prev, parsed];
      });
    };

    return () => {
      ws.close();
    };
  }, []);

  useEffect(() => {
    let lastTimeStamp: number | null = null;
    let frames = 0;
    const track = (timestamp: number) => {
      if (lastTimeStamp === null) {
        lastTimeStamp = timestamp;
      }
      frames += 1;
      const delta = timestamp - lastTimeStamp;

      if (delta >= 1000) {
        let fps = frames;
        frames = 0;
        lastTimeStamp = timestamp;
        setFps(fps);
      }
      rafId.current = window.requestAnimationFrame(track);
    };
    rafId.current = window.requestAnimationFrame(track);
    return () => {
      if (rafId.current !== null) {
        window.cancelAnimationFrame(rafId.current);
      }
    };
  }, []);

  const recentMessages = useMemo(() => {
    const slice = buffer.slice(-25);
    return slice.reverse();
  }, [buffer]);

  return (
    <div className="app">
      <header>
        <h1>WebSocket Flood Client</h1>
        <p>
          Listening to <code>{WS_URL}</code> and updating React state on each
          message. A cooperative scheduler would eventually help smooth out
          these renders.
        </p>
      </header>

      <section className="stats">
        <span>FPS: {fps}</span>
        <div>
          <h2>Status</h2>
          <p className={`status status-${status}`}>{status}</p>
        </div>
        <div>
          <h2>Total messages</h2>
          <p>{totalMessages.toLocaleString()}</p>
        </div>
        <div>
          <h2>Messages / second</h2>
          <p>{messagesPerSecond}</p>
        </div>
        <div>
          <h2>Approx. latency</h2>
          <p>{latencyMs == null ? '–' : `${latencyMs} ms`}</p>
        </div>
        <div>
          <h2>Buffered items</h2>
          <p>
            {buffer.length} / {MAX_BUFFER}
          </p>
        </div>
        <div>
          <h2>Render count</h2>
          <p>{renderCounter.current.toLocaleString()}</p>
        </div>
      </section>

      <section className="messages">
        <h2>Latest messages</h2>
        <p>
          Rendering the latest 25 messages (updates reverse chronological
          order).
        </p>
        <div className="message-grid">
          {recentMessages.map((message) => (
            <article key={message.sequence}>
              <header>
                <span className="sequence">#{message.sequence}</span>
                <span className="age">
                  {Date.now() - message.publishedAt} ms old
                </span>
              </header>
              <dl>
                <div>
                  <dt>Load</dt>
                  <dd>{message.loadFactor.toFixed(3)}</dd>
                </div>
                <div>
                  <dt>CPU</dt>
                  <dd>{message.payload.cpu.toFixed(3)}</dd>
                </div>
                <div>
                  <dt>Memory</dt>
                  <dd>{message.payload.memory.toFixed(3)}</dd>
                </div>
                <div>
                  <dt>Burst slot</dt>
                  <dd>{message.payload.iteration}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
