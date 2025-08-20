'use client';
import { useState } from 'react';
import { apiFetch } from '@/lib/api';

export default function ClientDemoPage() {
  const [out, setOut] = useState('');
  const [busy, setBusy] = useState(false);

  const runHealth = async () => {
    setBusy(true);
    try {
      const res = await apiFetch('/health');
      setOut(JSON.stringify(await res.json(), null, 2));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setOut(`Error: ${msg}`);
    } finally {
      setBusy(false);
    }
  };

  const runGreet = async () => {
    setBusy(true);
    try {
      const res = await apiFetch('/workflows/greet', {
        method: 'POST',
        body: JSON.stringify({ name: 'Arun' }),
      });
      setOut(JSON.stringify(await res.json(), null, 2));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setOut(`Error: ${msg}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <h2>Client Demo</h2>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => void runHealth()} disabled={busy}>
          {busy ? '...' : 'GET /health'}
        </button>
        <button onClick={() => void runGreet()} disabled={busy}>
          {busy ? '...' : 'POST /workflows/greet'}
        </button>
      </div>
      <pre
        style={{
          background: '#111',
          color: '#0f0',
          padding: 12,
          borderRadius: 6,
        }}
      >
        {out || 'Output will appear here'}
      </pre>
    </div>
  );
}
