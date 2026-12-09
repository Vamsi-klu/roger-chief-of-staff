import { daysBetween, firstName, timeOfDay } from "./text";
import type { AppState } from "./types";

export type FocusKind = "deliver" | "reply" | "prep" | "grade" | "nudge" | "materials" | "custom";

export interface FocusItem {
  key: string;
  kind: FocusKind;
  title: string;
  detail: string;
  score: number;
  href: string;
  action: string;
  personId?: string;
}

const KIND_LABEL: Record<FocusKind, string> = {
  deliver: "You owe",
  reply: "Reply",
  prep: "Prep",
  grade: "Close the loop",
  nudge: "Nudge",
  materials: "Materials",
  custom: "To do",
};
export const kindLabel = (k: FocusKind) => KIND_LABEL[k];

/**
 * The desk: one prioritised list built from every source (asks, inbox,
 * meetings, your own to-dos). The top item is what to do now.
 */
export function computeFocus(s: AppState, now = new Date()): FocusItem[] {
  const items: FocusItem[] = [];
  const name = (id: string) => s.people.find((p) => p.id === id)?.name ?? id;
  const hoursUntil = (iso: string) => (new Date(iso).getTime() - now.getTime()) / 3_600_000;

  for (const a of s.asks) {
    if (a.status !== "open") continue;
    const overdue = daysBetween(a.dueAt, now);
    if (a.direction === "mine") {
      items.push({
        key: `deliver:${a.id}`, kind: "deliver", personId: a.personId,
        title: `Send ${firstName(name(a.personId))}: ${a.what}`,
        detail: overdue > 0 ? `You promised this ${overdue} day${overdue === 1 ? "" : "s"} ago — ${firstName(name(a.personId))} is waiting.` : `Due ${overdue === 0 ? "today" : "tomorrow"}. Asked via ${a.source}.`,
        score: overdue > 0 ? 88 + overdue * 3 : overdue >= -1 ? 70 : 40,
        href: `/follow-ups?focus=${a.id}`, action: "Open in Follow-ups",
      });
    } else if (overdue > 0) {
      const lastNudge = a.nudges.at(-1);
      if (lastNudge && daysBetween(lastNudge.at, now) < 2) continue;
      items.push({
        key: `nudge:${a.id}`, kind: "nudge", personId: a.personId,
        title: `Nudge ${firstName(name(a.personId))} about ${a.what.charAt(0).toLowerCase()}${a.what.slice(1)}`,
        detail: `Asked ${daysBetween(a.askedAt, now)} days ago, ${overdue} day${overdue === 1 ? "" : "s"} overdue${a.nudges.length ? `, nudged ${a.nudges.length}×` : ""}.`,
        score: Math.min(84, 50 + overdue * 4),
        href: `/follow-ups?focus=${a.id}`, action: "Draft nudge",
      });
    }
  }

  for (const e of s.emails) {
    if (e.status !== "waiting") continue;
    const waited = daysBetween(e.receivedAt, now);
    if (!e.important && waited < 3) continue;
    items.push({
      key: `reply:${e.id}`, kind: "reply", personId: e.fromId,
      title: `Reply to ${firstName(name(e.fromId))}: ${e.subject}`,
      detail: waited >= 2 ? `Waiting on you for ${waited} days.` : waited === 1 ? "Arrived yesterday." : "Arrived today.",
      score: e.important ? (waited >= 2 ? 82 + waited * 2 : 58 + waited * 6) : 30,
      href: `/inbox?focus=${e.id}`, action: e.draft ? "Review draft" : "Draft reply",
    });
  }

  for (const m of s.meetings) {
    const h = hoursUntil(m.start);
    if (h > -1 && h < 48 && m.preRead?.receivedAt && !m.briefing) {
      items.push({
        key: `prep:${m.id}`, kind: "prep",
        title: `Prep for ${m.title} (${h < 24 && new Date(m.start).getDate() === now.getDate() ? "today" : "tomorrow"} ${timeOfDay(m.start)})`,
        detail: `${m.preRead.pages}-page pre-read arrived. Get the 3–4 things not to miss.`,
        score: h < 6 ? 86 : h < 24 ? 72 : 52,
        href: `/briefings?focus=${m.id}`, action: "Generate briefing",
      });
    }
    if (h > 0 && h < 48 && m.preRead && !m.preRead.receivedAt) {
      const owner = m.attendeeIds[0];
      items.push({
        key: `materials:${m.id}`, kind: "materials", personId: owner,
        title: `Pre-read for ${m.title} hasn't arrived`,
        detail: `Meeting ${h < 24 ? "today" : "tomorrow"} at ${timeOfDay(m.start)}. Ask ${firstName(name(owner))} to send it.`,
        score: 44, href: `/briefings?focus=${m.id}`, action: "View meeting",
      });
    }
    if (h < 0 && m.briefing && !m.grade) {
      items.push({
        key: `grade:${m.id}`, kind: "grade",
        title: `Grade the briefing for ${m.title}`,
        detail: "Compare it with what the meeting actually covered, so the next one is sharper.",
        score: 64, href: `/briefings?focus=${m.id}`, action: "Grade & learn",
      });
    }
  }

  for (const t of s.tasks) {
    items.push({ key: `custom:${t.id}`, kind: "custom", title: t.title, detail: t.detail ?? "", score: t.priority, href: "/", action: "Mark done" });
  }

  return items
    .filter((i) => {
      const o = s.desk[i.key];
      if (!o) return true;
      if (o.done) return false;
      return !(o.snoozedUntil && new Date(o.snoozedUntil) > now);
    })
    .sort((a, b) => b.score - a.score);
}
