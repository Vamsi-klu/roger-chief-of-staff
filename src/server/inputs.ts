import { z } from "zod";

// Request payloads for /api/ai/[task], validated before anything runs.
const str = (max: number) => z.string().max(max);
const lessons = z.array(str(400)).max(30).default([]);
const person = z.object({ name: str(120), role: str(160).default("") });

export const BriefingInput = z.object({
  meetingTitle: str(200),
  attendees: z.array(str(160)).max(30).default([]),
  document: str(40_000).min(20),
  lessons,
});
export const GradeInput = z.object({
  meetingTitle: str(200),
  briefing: z.object({
    points: z.array(z.object({ title: str(400), why: str(400) })).max(8),
    questions: z.array(str(400)).max(6).default([]),
  }),
  notes: str(20_000).min(10),
  lessons,
});
export const DraftInput = z.object({
  me: str(120),
  from: person,
  subject: str(300),
  body: str(20_000),
  lessons,
});
export const LearnInput = z.object({
  subject: str(300),
  original: str(20_000),
  draft: str(10_000),
  sent: str(10_000),
  lessons,
});
export const NudgeInput = z.object({
  me: str(120),
  person,
  what: str(400),
  source: str(40),
  askedDaysAgo: z.number().int(),
  overdueDays: z.number().int(),
  priorNudges: z.array(str(1000)).max(10).default([]),
  lessons,
});
export const ExtractInput = z.object({
  notes: str(20_000).min(5),
  people: z.array(str(120)).max(60),
  me: str(120),
});

export type BriefingInput = z.infer<typeof BriefingInput>;
export type GradeInput = z.infer<typeof GradeInput>;
export type DraftInput = z.infer<typeof DraftInput>;
export type LearnInput = z.infer<typeof LearnInput>;
export type NudgeInput = z.infer<typeof NudgeInput>;
export type ExtractInput = z.infer<typeof ExtractInput>;
