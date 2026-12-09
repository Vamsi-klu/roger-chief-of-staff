import "server-only";
import type { BriefingOut, DraftOut, ExtractOut, GradeOut, LearnOut, NudgeOut } from "@/lib/ai-contract";
import { firstName, keywords, overlap, percentKept, sentences, words } from "@/lib/text";
import type { BriefingInput, DraftInput, ExtractInput, GradeInput, LearnInput, NudgeInput } from "./inputs";

// Offline "demo engine": deterministic heuristics that mimic each loop so the
// MVP works end to end without an API key. Claude replaces these when configured.

const has = (s: string, re: RegExp) => re.test(s.toLowerCase());

function clip(s: string, n = 120) {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
}

export function demoBriefing({ document, lessons }: BriefingInput): BriefingOut {
  const skipBackground = lessons.some((l) => has(l, /background|history/));
  // Short fragments ("Required by policy; no slip allowed.") get the previous sentence as context.
  const withContext: string[] = [];
  for (const line of document.split(/\n+/)) {
    const ss = sentences(line);
    ss.forEach((s, i) => withContext.push(s.length < 70 && i > 0 && ss[i - 1].length < 90 ? `${ss[i - 1]} ${s}` : s));
  }
  const scored = withContext
    .filter((s) => !/^(summary|context|proposal|background)\.?$/i.test(s))
    .map((s, i) => {
      let score = 0;
      const tags: string[] = [];
      if (has(s, /decision|decide|approve (the|v\d|it)|need an answer|sign-off|needs? (a|your) call/)) { score += 4; tags.push("decision"); }
      if (has(s, /\$|cost|budget|inference/)) { score += 2.5; tags.push("cost"); }
      if (has(s, /risk|slip|miss|late|false-positive|noisy|anger/)) { score += 2; tags.push("risk"); }
      if (has(s, /teen|under-16|under 16|minor/)) { score += 2; tags.push("teen"); }
      if (has(s, /launch|date|jan|feb|mar|week|deadline|by /)) { score += 1; tags.push("date"); }
      if (has(s, /headcount|engineer|staff/)) { score += 1.5; tags.push("people"); }
      score += Math.min(2, (s.match(/\d/g) ?? []).length * 0.25);
      for (const l of lessons) score += Math.min(1.5, overlap(s, l) * 0.5);
      if (has(s, /background|appendix|history of/)) score -= skipBackground ? 8 : 2;
      score -= i * 0.05; // gentle preference for earlier sentences
      return { s, score, tags };
    })
    .sort((a, b) => b.score - a.score);

  const picked: typeof scored = [];
  for (const c of scored) {
    if (picked.length === 4) break;
    if (picked.some((p) => overlap(p.s, c.s) >= 4)) continue;
    picked.push(c);
  }

  const why = (tags: string[]) => {
    if (tags.includes("decision")) return "Needs a call in this meeting — decide who owns it and by when.";
    if (tags.includes("cost")) return "Changes spend; check it against what Finance has approved.";
    if (tags.includes("teen")) return "Touches teen safety, a standing top priority.";
    if (tags.includes("risk")) return "A risk to a date or a commitment you have made.";
    if (tags.includes("people")) return "Moves headcount between teams.";
    return "Context you are likely to be asked about.";
  };

  const questions: string[] = [];
  if (picked.some((p) => p.tags.includes("decision"))) questions.push("Who owns this decision, and what do they need from me to make it by Friday?");
  if (picked.some((p) => p.tags.includes("cost"))) questions.push("What does the cost look like at 10x usage, and who has approved it?");
  if (picked.some((p) => p.tags.includes("risk"))) questions.push("What is the fallback if the riskiest item slips?");

  return {
    points: picked.map((p) => ({ title: clip(p.s), why: why(p.tags) })),
    questions: questions.slice(0, 3),
  };
}

export function demoGrade({ briefing, notes, lessons: existing }: GradeInput): GradeOut {
  const covered = briefing.points
    .map((p, i) => ({ i, hit: overlap(`${p.title} ${p.why}`, notes) >= 2 }))
    .filter((x) => x.hit)
    .map((x) => x.i);

  const important = sentences(notes).filter((s) =>
    has(s, /decision|decided|debate|pushed|concern|made the call|main|approved|owns/),
  );
  const missed = important
    .filter((s) => briefing.points.every((p) => overlap(p.title, s) < 2))
    .slice(0, 3)
    .map((s) => clip(s, 140));

  const frac = briefing.points.length ? covered.length / briefing.points.length : 0;
  const score = Math.max(1, Math.min(5, 1 + Math.round(frac * 4) - Math.min(2, missed.length)));

  const candidates: string[] = [];
  for (const m of missed) {
    if (has(m, /cost|budget|\$|10x|model/)) candidates.push("Always surface cost scenarios (e.g. at 10x usage) and who approved them; Jordan pushes on cost before committing to a launch.");
    else if (has(m, /owns|owner|decide|decision/)) candidates.push("Name who owns each open decision and the deadline for it.");
    else if (has(m, /teen|under-16|parent|safety/)) candidates.push("Flag anything that changes teen accounts or safety defaults, even when it looks settled.");
    else if (has(m, /debate|concern|pushed|contested/)) candidates.push("Lead with the most contested trade-off; that is where the meeting time goes.");
    else candidates.push(`Flag topics like "${keywords(m).filter((w) => !/^(jordan|pushed|hard|wants|main|long)$/.test(w)).slice(0, 3).join(" ")}" earlier — they came up but the briefing missed them.`);
  }
  if (has(notes, /jordan (made the call|pushed|wants)/)) candidates.push("Call out where Jordan is expected to make or push on a decision.");
  const lessons = [...new Set(candidates)].filter((l) => existing.every((k) => overlap(k, l) < 4)).slice(0, 2);
  return { score, covered, missed, lessons };
}

export function demoDraft({ from, subject, body, lessons }: DraftInput): DraftOut {
  const name = firstName(from.name);
  const short = lessons.some((l) => has(l, /under|short|four sentences|trim/));
  const dash = lessons.some((l) => has(l, /em dash|—/));
  const signJ = lessons.find((l) => /sign off with/i.test(l))?.match(/"([^"]+)"/)?.[1];
  const text = `${subject}\n${body}`.toLowerCase();

  const lines: string[] = [];
  if (!lessons.some((l) => has(l, /hope you're well|pleasantries/))) lines.push("I hope you're doing well, and thanks for reaching out.");

  if (/minutes|grab|meet|walk you through/.test(text)) {
    lines.push("Happy to — let's do Thursday at 3pm; I'll send the invite.");
    if (/intro/.test(text)) lines.push("On the intro: I'll send it today.");
  } else if (/sign-off|sign off|confirm/.test(text)) {
    lines.push("Yes — I'm OK signing off on the base case now.");
    lines.push("Let's revisit as soon as the 10x scenario lands; send it straight to me.");
  } else if (/comment|piece|deadline|reporter|article/.test(text)) {
    lines.push("Thanks for reaching out. Our comms team can walk you through how the labels will work, including for teens, before your Friday deadline.");
    lines.push("I'll connect you today.");
  } else if (/should i|tell the|directly/.test(text)) {
    lines.push("I'll tell the team myself — it should come from me.");
    lines.push("Let's agree the message after the review tomorrow.");
  } else {
    lines.push("Thanks — this is helpful. No changes from my side.");
  }
  if (!short) lines.push("Let me know if there is anything else you need from me in the meantime, and I'm happy to discuss further.");

  const greeting = dash ? `${name} —` : `Hi ${name},`;
  const signoff = signJ ?? "Best regards,\nJordan";
  return { draft: `${greeting}\n\n${lines.join(" ")}\n\n${signoff}` };
}

export function demoLearn({ draft, sent, lessons }: LearnInput): LearnOut {
  const out: string[] = [];
  const dw = words(draft).length;
  const sw = words(sent).length;
  if (sw < dw * 0.75) out.push(`Write shorter: Jordan cut this draft from ${dw} to ${sw} words.`);
  if (/hope you/i.test(draft) && !/hope you/i.test(sent)) out.push("Skip pleasantries such as \"I hope you're doing well\".");

  const lastLine = (s: string) => s.trim().split("\n").filter(Boolean).pop()?.trim() ?? "";
  const firstLine = (s: string) => s.trim().split("\n")[0]?.trim() ?? "";
  if (lastLine(sent) && lastLine(sent) !== lastLine(draft) && lastLine(sent).length <= 20) {
    out.push(`Sign off with "${lastLine(sent)}".`);
  }
  if (firstLine(sent) !== firstLine(draft) && firstLine(sent).length <= 24) {
    out.push(`Open like this: "${firstLine(sent)}".`);
  }
  const timeRe = /\b(monday|tuesday|wednesday|thursday|friday|tomorrow|today|\d{1,2}(am|pm))\b/i;
  if (timeRe.test(sent) && !timeRe.test(draft)) out.push("Commit to a specific day or time for the next step.");
  if (percentKept(draft, sent) > 92) return { lessons: [] };

  const fresh = out.filter((l) => lessons.every((k) => overlap(k, l) < 3));
  return { lessons: fresh.slice(0, 2) };
}

export function demoNudge({ person, what, askedDaysAgo, overdueDays, priorNudges, lessons }: NudgeInput): NudgeOut {
  const name = firstName(person.name);
  const warm = lessons.some((l) => has(l, /warm|help unblocking|offer help/));
  const when = overdueDays > 0 ? `it was due ${overdueDays} day${overdueDays === 1 ? "" : "s"} ago` : "it's due soon";
  const msg = priorNudges.length
    ? `Hi ${name} — following up again on ${lowerFirst(what)} (asked ${askedDaysAgo} days ago; ${when}). Can you send whatever you have by tomorrow, even rough? If something is blocking it, tell me and I'll help clear it.`
    : `Hi ${name} — friendly nudge on ${lowerFirst(what)}. I asked ${askedDaysAgo} days ago and ${when}.${warm ? " Anything blocking it that I can help unblock?" : ""} A rough version is fine if that's quicker.`;
  return { message: msg };
}

function lowerFirst(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

export function demoExtract({ notes, people, me }: ExtractInput): ExtractOut {
  const firstNames = new Map(people.map((p) => [firstName(p).toLowerCase(), p]));
  const meFirst = firstName(me).toLowerCase();
  const items: ExtractOut["items"] = [];
  const verbs = "(to|will|owns|drafts|sends|send|brings|bring|proposes|propose|updates|update|sets up|set up|decides|shares|share|reviews|review|follows up|writes|write)";

  for (const raw of notes.split(/\n|;|(?<=\.)\s+/)) {
    const s = raw.replace(/^[-*•\s]*(action items?:)?\s*/i, "").trim();
    if (s.length < 6) continue;
    const m = s.match(new RegExp(`^(I|I'll|I will|[A-Z][a-zà-ÿ]+)\\s+${verbs}\\b\\s*(.*)$`, "i")) ?? s.match(/^(I'll|I will)\s+(.*)$/i);
    if (!m) continue;
    const who = m[1].toLowerCase();
    const rest = (m[3] ?? m[2] ?? "").replace(/\.$/, "");
    const verb = m[3] !== undefined ? m[2] : "";
    const what = `${verb && !["to", "will"].includes(verb.toLowerCase()) ? `${verb} ` : ""}${rest}`.trim();
    if (!what) continue;
    const dueInDays = dueFrom(s);
    const capital = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
    if (who === "i" || who === "i'll" || who === "i will" || who === meFirst) {
      const other = [...firstNames.keys()].find((n) => s.toLowerCase().includes(n));
      items.push({ direction: "mine", personName: other ? firstNames.get(other)! : "the team", what: capital(what), dueInDays });
    } else if (firstNames.has(who)) {
      items.push({ direction: "theirs", personName: firstNames.get(who)!, what: capital(what), dueInDays });
    }
  }
  return { items };
}

function dueFrom(s: string): number {
  const t = s.toLowerCase();
  if (/tomorrow/.test(t)) return 1;
  if (/today|eod/.test(t)) return 0;
  if (/next week/.test(t)) return 7;
  const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const hit = days.findIndex((d) => t.includes(d));
  if (hit >= 0) {
    const diff = (hit - new Date().getDay() + 7) % 7;
    return diff === 0 ? 7 : diff;
  }
  return 7;
}
