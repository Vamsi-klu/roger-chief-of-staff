import "server-only";

// Best-effort, per-instance limit on Claude calls per visitor so a public demo
// link can't run up the API bill. Past the limit, the demo engine answers.
const WINDOW_MS = 10 * 60_000;
const LIMIT = Number(process.env.ROGER_CLAUDE_CALLS_PER_10MIN || 40);
const hits = new Map<string, number[]>();

export function allow(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}
