import { NextResponse } from 'next/server';
import { apiFetch } from '@/lib/api';

export async function GET() {
  try {
    const res = await apiFetch('/health');
    const data = await res.json();
    // Expose which base URL was used (debug only; safe in dev)
    const usedBase = process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || '';
    return NextResponse.json(data, {
      status: 200,
      headers: usedBase ? { 'x-api-base-url': usedBase } : undefined,
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: 'Upstream error', detail }, { status: 502 });
  }
}
