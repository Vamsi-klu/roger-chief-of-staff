// Small text utilities shared by the client and the offline demo engine.

export function words(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9$%'\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Percentage of the draft's words that survive, in order, in the sent text (word-level LCS). */
export function percentKept(draft: string, sent: string): number {
  const a = words(draft);
  const b = words(sent);
  if (a.length === 0) return 0;
  const prev = new Array(b.length + 1).fill(0);
  const cur = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = cur[j];
  }
  return Math.round((prev[b.length] / a.length) * 100);
}

const STOP = new Set(
  "the a an and or of to in on for with is are be was were we our you your it its this that at by as from will can if not no yes has have had do does but so than then into out up about over more most which who what when how they them their there here also just should would could need needs".split(" "),
);

export function keywords(s: string): string[] {
  return words(s).filter((w) => w.length > 2 && !STOP.has(w));
}

export function overlap(a: string, b: string): number {
  const kb = new Set(keywords(b));
  return keywords(a).filter((w) => kb.has(w)).length;
}

export function sentences(s: string): string[] {
  return s
    .split(/(?<=[.!?])\s+|\n+/)
    .map((x) => x.trim())
    .filter((x) => x.length > 12);
}

export function firstName(full: string) {
  return full.split(" ")[0];
}

export function daysBetween(a: string | Date, b: string | Date) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000);
}

export function relDays(iso: string, now = new Date()): string {
  const d = daysBetween(now, iso);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return d > 0 ? `in ${d} days` : `${-d} days ago`;
}

export function timeOfDay(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function dayLabel(iso: string) {
  return new Date(iso).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}
