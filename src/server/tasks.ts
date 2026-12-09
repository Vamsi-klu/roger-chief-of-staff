import "server-only";
import { BriefingOut, DraftOut, ExtractOut, GradeOut, LearnOut, NudgeOut } from "@/lib/ai-contract";
import { structured } from "./claude";
import { demoBriefing, demoDraft, demoExtract, demoGrade, demoLearn, demoNudge } from "./demo";
import * as In from "./inputs";

const list = (xs: string[]) => (xs.length ? xs.map((x) => `- ${x}`).join("\n") : "(none yet)");

/** Each task: input schema, Claude prompt, and the offline demo implementation. */
export const TASKS = {
  briefing: {
    input: In.BriefingInput,
    demo: demoBriefing,
    claude: (i: In.BriefingInput) =>
      structured(
        BriefingOut,
        `Write a pre-meeting briefing: the three or four things the reader must not miss, most important first, plus one to three sharp questions to ask. Prefer decisions the reader must make, cost or headcount changes, date risks and commitments. Skip background the reader already knows.`,
        `Meeting: ${i.meetingTitle}\nAttendees: ${i.attendees.join(", ") || "n/a"}\n\nLearned preferences (follow these):\n${list(i.lessons)}\n\n<document>\n${i.document}\n</document>`,
        "medium",
      ),
  },
  grade: {
    input: In.GradeInput,
    demo: demoGrade,
    claude: (i: In.GradeInput) =>
      structured(
        GradeOut,
        `Grade a pre-meeting briefing against what the meeting actually covered (from the notes). Score 1-5. List which briefing points were discussed (by zero-based index), what mattered but was missed, and one or two durable lessons about what this reader cares about that will make the next briefing better. Lessons must be general preferences, not facts about this one meeting, and must not repeat existing preferences.`,
        `Meeting: ${i.meetingTitle}\n\nExisting preferences:\n${list(i.lessons)}\n\nBriefing points:\n${i.briefing.points.map((p, n) => `${n}. ${p.title} — ${p.why}`).join("\n")}\n\n<notes>\n${i.notes}\n</notes>`,
        "medium",
      ),
  },
  draft: {
    input: In.DraftInput,
    demo: demoDraft,
    claude: (i: In.DraftInput) =>
      structured(
        DraftOut,
        `Draft a reply email in the user's voice. It is saved as a draft for the user to edit; it is never sent automatically. Follow every learned style preference exactly (greeting, length, sign-off). Do not commit to facts that are not in the email; when unsure, propose a next step instead.`,
        `You are drafting for: ${i.me}\nFrom: ${i.from.name} (${i.from.role})\nSubject: ${i.subject}\n\nLearned style preferences:\n${list(i.lessons)}\n\n<email>\n${i.body}\n</email>`,
        "low",
      ),
  },
  learn: {
    input: In.LearnInput,
    demo: demoLearn,
    claude: (i: In.LearnInput) =>
      structured(
        LearnOut,
        `Compare the AI-written draft with the email the user actually sent. Infer zero to two durable, reusable style rules that explain the user's edits (tone, length, structure, greeting, sign-off, how they commit to next steps). Return no lessons if the edit was trivial or the rule already exists.`,
        `Subject: ${i.subject}\n\nExisting rules:\n${list(i.lessons)}\n\n<email>\n${i.original}\n</email>\n\n<draft>\n${i.draft}\n</draft>\n\n<sent>\n${i.sent}\n</sent>`,
        "low",
      ),
  },
  nudge: {
    input: In.NudgeInput,
    demo: demoNudge,
    claude: (i: In.NudgeInput) =>
      structured(
        NudgeOut,
        `Write a short follow-up message (Slack or email) nudging a colleague about something they owe the user. Warm, direct, two or three sentences, no guilt-tripping. Follow the learned preferences.`,
        `From: ${i.me}\nTo: ${i.person.name} (${i.person.role})\nThey owe: ${i.what}\nOriginally asked via ${i.source}, ${i.askedDaysAgo} days ago. ${i.overdueDays > 0 ? `Overdue by ${i.overdueDays} days.` : "Due soon."}\nPrevious nudges:\n${list(i.priorNudges)}\n\nLearned preferences:\n${list(i.lessons)}`,
        "low",
      ),
  },
  extract: {
    input: In.ExtractInput,
    demo: demoExtract,
    claude: (i: In.ExtractInput) =>
      structured(
        ExtractOut,
        `Extract commitments from meeting notes or messages: things a named person agreed to deliver to the user ("theirs"), and things the user agreed to deliver ("mine"). Use only these known people for personName when possible. Skip vague statements with no deliverable.`,
        `The user is ${i.me}. Known people: ${i.people.join(", ")}\n\n<notes>\n${i.notes}\n</notes>`,
        "low",
      ),
  },
} as const;

export type TaskName = keyof typeof TASKS;
