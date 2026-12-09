// Core data model for Roger. Every record in the demo is fictional test data.

export type Loop = "email" | "briefing" | "roger";
export type Engine = "claude" | "demo";

export interface Person {
  id: string;
  name: string;
  role: string;
  color: string; // avatar background
  email: string;
}

export type AskSource = "meeting" | "email" | "slack";

export interface Nudge {
  at: string;
  text: string;
}

/** Follow-ups: something one person asked another for. */
export interface Ask {
  id: string;
  /** "theirs" = someone owes me; "mine" = I owe someone. */
  direction: "theirs" | "mine";
  personId: string;
  what: string;
  source: AskSource;
  sourceRef: string;
  askedAt: string;
  dueAt: string;
  status: "open" | "delivered";
  deliveredAt?: string;
  nudges: Nudge[];
}

export interface BriefingPoint {
  title: string;
  why: string;
}

export interface Briefing {
  generatedAt: string;
  engine: Engine;
  points: BriefingPoint[];
  questions: string[];
  lessonsUsed: number;
}

export interface Grade {
  gradedAt: string;
  engine: Engine;
  score: number; // 1-5
  covered: number[]; // indices of briefing points the meeting actually covered
  missed: string[]; // what mattered but the briefing missed
  lessons: string[];
}

export interface Meeting {
  id: string;
  title: string;
  start: string;
  durationMin: number;
  attendeeIds: string[];
  preRead?: {
    title: string;
    pages: number;
    body: string;
    receivedAt?: string; // undefined = not received yet
  };
  /** Sample outcome notes shipped with the demo so the loop can be closed end to end. */
  demoOutcome?: string;
  outcomeNotes?: string;
  briefing?: Briefing;
  grade?: Grade;
}

export interface Email {
  id: string;
  fromId: string;
  subject: string;
  body: string;
  receivedAt: string;
  important: boolean;
  status: "waiting" | "replied";
  draft?: { text: string; generatedAt: string; engine: Engine; lessonsUsed: number };
  sent?: {
    text: string;
    sentAt: string;
    kept: number; // % of the AI draft that survived the user's edits
    lessons: string[];
  };
}

export interface MemoryItem {
  id: string;
  loop: Loop;
  text: string;
  learnedAt: string;
  source: string;
  active: boolean;
}

export interface CustomTask {
  id: string;
  title: string;
  detail?: string;
  priority: number;
  createdAt: string;
}

export interface DeskOverride {
  snoozedUntil?: string;
  done?: boolean;
}

export interface ImpactEvent {
  id: string;
  type: string;
  label: string;
  at: string;
  minutesSaved: number;
}

export interface TrendPoint {
  date: string;
  label: string;
  value: number;
}

export interface AppState {
  version: number;
  seededAt: string;
  me: Person;
  company: string;
  people: Person[];
  asks: Ask[];
  meetings: Meeting[];
  emails: Email[];
  memory: MemoryItem[];
  tasks: CustomTask[];
  desk: Record<string, DeskOverride>;
  events: ImpactEvent[];
  briefingTrend: TrendPoint[]; // score 1-5 per graded meeting
  draftTrend: TrendPoint[]; // % of draft kept per sent email
  feedback: { at: string; rating: number; comment: string }[];
  welcomed: boolean;
}
