import { z } from "zod";

// Shapes shared by the client and the /api/ai/[task] route. The same zod
// schemas drive Claude's structured outputs on the server.

export const BriefingOut = z.object({
  points: z
    .array(z.object({ title: z.string().describe("The thing not to miss, one line"), why: z.string().describe("Why it matters to the reader, one line") }))
    .describe("Three or four points, most important first"),
  questions: z.array(z.string()).describe("One to three sharp questions to ask in the meeting"),
});
export type BriefingOut = z.infer<typeof BriefingOut>;

export const GradeOut = z.object({
  score: z.number().int().describe("1 (missed everything) to 5 (nailed what mattered)"),
  covered: z.array(z.number().int()).describe("Zero-based indices of briefing points the meeting actually discussed"),
  missed: z.array(z.string()).describe("Things that mattered in the meeting that the briefing did not flag"),
  lessons: z.array(z.string()).describe("One or two durable, reusable preferences to apply to future briefings"),
});
export type GradeOut = z.infer<typeof GradeOut>;

export const DraftOut = z.object({ draft: z.string() });
export type DraftOut = z.infer<typeof DraftOut>;

export const LearnOut = z.object({
  lessons: z.array(z.string()).describe("Zero to two new, durable style rules learned from the edit"),
});
export type LearnOut = z.infer<typeof LearnOut>;

export const NudgeOut = z.object({ message: z.string() });
export type NudgeOut = z.infer<typeof NudgeOut>;

export const ExtractOut = z.object({
  items: z.array(
    z.object({
      direction: z.enum(["theirs", "mine"]).describe("theirs = someone owes the user; mine = the user owes someone"),
      personName: z.string(),
      what: z.string(),
      dueInDays: z.number().int().describe("Best guess of days until due; 7 if unspecified"),
    }),
  ),
});
export type ExtractOut = z.infer<typeof ExtractOut>;

export type AiTask = "briefing" | "grade" | "draft" | "learn" | "nudge" | "extract";

export interface AiEnvelope<T> {
  engine: "claude" | "demo";
  model?: string;
  note?: string;
  data: T;
}
