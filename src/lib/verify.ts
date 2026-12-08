import type { Verdict } from './measure';

/**
 * Asks Okio's checker (Supabase Edge Function `verify-proof`, which calls Claude with the photos) whether a
 * proof is real. Without a server configured (development, web preview) it answers 'preview': counted, and
 * the screen says it wasn't really checked.
 */
export type Check =
  | { kind: 'read'; pages: number; summary: string; images: string[] }
  | { kind: 'meal'; diet: string; images: string[] }
  | { kind: 'photo'; label: string; images: string[] };

export type CheckResult = { verdict: Verdict; reason: string };

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** Steps shown while Okio checks, so the wait feels shorter (occupied time). */
export const CHECK_STEPS: Record<Check['kind'], string[]> = {
  read: ['Looking at your page', 'Reading what you wrote', 'Comparing the two', 'Almost there'],
  meal: ['Looking at your plate', 'Checking it against your diet', 'Almost there'],
  photo: ['Looking at your photo', 'Making sure it was taken now', 'Almost there'],
};

export async function verifyProof(check: Check): Promise<CheckResult> {
  if (!URL || !KEY) {
    await new Promise((r) => setTimeout(r, 1800));
    return { verdict: 'preview', reason: "Counted, but not checked: Okio's checker isn't connected yet." };
  }
  try {
    const res = await fetch(`${URL}/functions/v1/verify-proof`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}`, apikey: KEY },
      body: JSON.stringify(check),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as { ok?: boolean; reason?: string };
    return { verdict: json.ok ? 'ok' : 'rejected', reason: json.reason ?? '' };
  } catch (e) {
    console.warn('[verify] failed', e);
    return { verdict: 'rejected', reason: "Okio couldn't check this right now. Check your connection and try again." };
  }
}
