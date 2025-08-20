/**
 * Centralized API utilities for UI.
 *
 * - Server-side (SSR/Route Handlers): uses API_BASE_URL (e.g., http://api:4000 in Docker)
 * - Client-side (browser): uses NEXT_PUBLIC_API_BASE_URL (e.g., http://localhost:4000)
 */

import { logger } from '@repo/logger';

const isServer = () => !(typeof globalThis === 'object' && 'window' in globalThis);

export function getApiBaseUrl(): string {
  if (isServer()) {
    const base = process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || '';
    // Guard: on the server, an empty base would turn into a relative fetch (self-call)
    if (!base) {
      throw new Error(
        'API base URL not configured. Set API_BASE_URL for server-side (or NEXT_PUBLIC_API_BASE_URL).',
      );
    }
    return base;
  }
  return process.env.NEXT_PUBLIC_API_BASE_URL || '';
}

/** Join base and path safely */
function joinUrl(base: string, path: string): string {
  if (/^https?:\/\//.test(path)) return path; // already absolute
  const b = (base || '').replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${b}${p}`;
}

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const url = joinUrl(getApiBaseUrl(), path);
  logger.info('APIBASEURL: ' + getApiBaseUrl());
  const res = await fetch(url, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    let body = '';
    try {
      body = await res.text();
    } catch {
      body = '';
    }
    throw new Error(`API error ${res.status}${body ? `: ${body}` : ''}`);
  }
  return res;
}

/**
 * --- Examples (commented) ---
 *
 * Server Component (App Router):
 *
 * // apps/ui/src/app/page.tsx
 * // import { apiFetch } from '../lib/api';
 * // export default async function Page() {
 * //   const res = await apiFetch('/health');
 * //   const data = await res.json();
 * //   return (
 * //     <pre>{JSON.stringify(data, null, 2)}</pre>
 * //   );
 * // }
 *
 * Route Handler:
 *
 * // apps/ui/src/app/api/echo/route.ts
 * // import { NextResponse } from 'next/server';
 * // import { apiFetch } from '../../../lib/api';
 * // export async function GET() {
 * //   const res = await apiFetch('/health');
 * //   const data = await res.json();
 * //   return NextResponse.json(data);
 * // }
 *
 * Client Component:
 *
 * // apps/ui/src/app/demo-client/page.tsx
 * // 'use client';
 * // import { useState } from 'react';
 * // import { apiFetch } from '../../lib/api';
 * // export default function ClientPage() {
 * //   const [out, setOut] = useState('');
 * //   async function run() {
 * //     const res = await apiFetch('/workflows/greet', {
 * //       method: 'POST',
 * //       body: JSON.stringify({ name: 'Arun' }),
 * //     });
 * //     setOut(JSON.stringify(await res.json()));
 * //   }
 * //   return (
 * //     <div>
 * //       <button onClick={run}>Run greet</button>
 * //       <pre>{out}</pre>
 * //     </div>
 * //   );
 * // }
 */
