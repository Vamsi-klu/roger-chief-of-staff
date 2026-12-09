import type { AppState, Person } from "./types";

// ---------------------------------------------------------------------------
// FICTIONAL TEST DATA. "Lumora" is not a real company and every person, email,
// meeting and document below is made up for the MVP demo. No real data is used.
// All timestamps are relative to the moment the demo is seeded, so it always
// looks current.
// ---------------------------------------------------------------------------

export const STATE_VERSION = 3;

const DAY = 86_400_000;
const HOUR = 3_600_000;

function iso(ms: number) {
  return new Date(ms).toISOString();
}

/** Today at hh:mm local time, shifted by `days`. */
function at(now: Date, days: number, hh: number, mm = 0) {
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  d.setHours(hh, mm, 0, 0);
  return d.toISOString();
}

export const ME: Person = {
  id: "me",
  name: "Jordan Ellis",
  role: "VP of Product, Lumora (fictional)",
  color: "#4f46e5",
  email: "jordan@lumora.example",
};

const PEOPLE: Person[] = [
  { id: "priya", name: "Priya Nair", role: "Engineering Director", color: "#0ea5e9", email: "priya@lumora.example" },
  { id: "marcus", name: "Marcus Lee", role: "Design Lead", color: "#f97316", email: "marcus@lumora.example" },
  { id: "sofia", name: "Sofia Martins", role: "Data Science Lead", color: "#10b981", email: "sofia@lumora.example" },
  { id: "dev", name: "Dev Kapoor", role: "Growth PM", color: "#e11d48", email: "dev@lumora.example" },
  { id: "hannah", name: "Hannah Cho", role: "Partnerships", color: "#9333ea", email: "hannah@lumora.example" },
  { id: "omar", name: "Omar Haddad", role: "Finance Business Partner", color: "#64748b", email: "omar@lumora.example" },
  { id: "lena", name: "Lena Fischer", role: "Trust & Safety Lead", color: "#d97706", email: "lena@lumora.example" },
  { id: "tomas", name: "Tomás Reyes", role: "Creator Programs", color: "#0d9488", email: "tomas@lumora.example" },
  { id: "riley", name: "Riley Park", role: "Reporter, TechDaily (fictional)", color: "#78716c", email: "riley@techdaily.example" },
];

const ROADMAP_PREREAD = `Q1 Roadmap Proposal — Lumora Core (v4)

Summary. We propose shipping four bets in Q1 and cutting three. Engineering capacity is 46 engineer-weeks lower than Q4 because two teams are covering on-call for the new messaging stack.

Bets we recommend keeping:
1. AI captions for short videos. Launch date moves from Jan 20 to Feb 10 because the speech model's latency on low-end Android is still 2.8s against a 1.5s target. Finance estimates inference cost at $310k per quarter at current usage.
2. Creator profile header redesign. Three design options exist; we need a decision on one by Jan 9 to hold the Feb launch.
3. Teen safety defaults (private-by-default for under-16 accounts). Required by our own policy commitment; no slip allowed.
4. Shared feeds in DMs ("Mix"), a small bet with 3 engineers.

Proposed cuts: the desktop uploader rewrite, the second phase of the analytics dashboard for creators, and the music sticker refresh.

Decision needed in this meeting: approve the cut list, and decide whether to move two engineers from Mix to AI captions to protect the Feb 10 date. The team is split; Marcus and Sofia prefer protecting Mix because early tests show +4% sends per impression.

Risks. If AI captions slip past Feb 28 we miss the creator festival launch moment. The cost model assumes 1x usage; at 10x usage inference cost would be roughly $3.1M per quarter, which Finance has not approved.

Background (pp. 3-9): history of the captions project, competitive landscape, full staffing tables, appendix of experiment results.`;

const PAYOUTS_PREREAD = `Creator Payouts v2 — Options Memo

Context. Creators say payouts are hard to predict. 61% of surveyed mid-size creators (10k-100k followers) rated payout clarity as poor.

Option A: Monthly fixed bonus pool split by watch time. Simple, predictable, but favours long videos and may reward low-quality content.
Option B: Per-reel payouts based on sends per impression and like rate. Aligns with quality signals but is volatile month to month.
Option C: Hybrid — a guaranteed floor for creators who post 8+ times a month plus a performance top-up.

Recommendation: Option C, piloted with 2,000 creators in two markets (Brazil and India) for 8 weeks.

Decision needed: approve the pilot and its budget of $1.2M. Hannah needs an answer before the label partners meeting because two labels asked whether music creators are eligible.

Open risk: Option B and C both depend on a sends-per-impression metric that Sofia's team says is noisy for accounts under 5k followers.`;

const LABELS_PREREAD = `AI Content Labels — Policy Draft v3

Proposal. Label any image or video that our classifiers or C2PA metadata identify as AI-generated or significantly AI-edited. Creators can self-disclose; undisclosed AI content detected later gets a label and, for repeat cases, reduced distribution.

Changes since v2: removed the penalty for first-time non-disclosure; added an appeals path with a 72-hour review target; labels now show in Reels, Explore and the main feed but not in DMs.

Teen accounts: AI labels are always shown and cannot be hidden.

Decision needed: approve v3 for a March 1 launch, and agree on the press line — TechDaily has asked for comment.

Risk: classifier false-positive rate is 3.4% on heavily filtered photos, which could anger beauty and travel creators.`;

const TEEN_PREREAD = `Teen Safety Feature Review — Status Update

Private-by-default for under-16 sign-ups is code complete. Rollout plan: 5% in week 1, 50% in week 2, 100% in week 3.
Open questions: whether existing under-16 accounts should be migrated (estimated 4% drop in public posts from that cohort), and whether parents get a notification.
Metrics: we will watch DM report rate, time spent, and the share of teens who switch back to public.`;

export function buildSeed(now: Date): AppState {
  const t = now.getTime();
  const ago = (days: number, hours = 0) => iso(t - days * DAY - hours * HOUR);
  const inDays = (days: number) => iso(t + days * DAY);

  const trendDates = [41, 36, 30, 25, 19, 13, 8, 4];
  const briefingScores = [2, 2, 3, 3, 4, 3, 4, 5];
  const briefingTitles = [
    "Search ranking review",
    "Reels quality council",
    "Messaging stack go/no-go",
    "Q4 planning offsite",
    "Creator festival kickoff",
    "Ads load experiment",
    "Threads cross-post review",
    "Design systems sync",
  ];
  const draftKept = [41, 48, 55, 61, 66, 72, 78, 84];
  const draftTitles = [
    "Re: Hiring plan",
    "Re: Offsite agenda",
    "Re: Captions cost",
    "Re: Press request",
    "Re: Partner dinner",
    "Re: Design crit",
    "Re: Experiment readout",
    "Re: Budget review",
  ];

  return {
    version: STATE_VERSION,
    seededAt: now.toISOString(),
    me: ME,
    company: "Lumora (fictional)",
    people: PEOPLE,
    asks: [
      {
        id: "a1", direction: "theirs", personId: "priya",
        what: "Revised Q1 roadmap with the cut list and staffing table",
        source: "meeting", sourceRef: "Roadmap pre-sync", askedAt: ago(12), dueAt: ago(5),
        status: "open", nudges: [],
      },
      {
        id: "a2", direction: "theirs", personId: "sofia",
        what: "Retention cohort analysis: under-18 vs 25-34 after the feed change",
        source: "email", sourceRef: "Re: Feed change results", askedAt: ago(9), dueAt: ago(2),
        status: "open", nudges: [],
      },
      {
        id: "a3", direction: "theirs", personId: "omar",
        what: "Cost model for AI captions at 10x usage",
        source: "meeting", sourceRef: "Captions budget pre-read", askedAt: ago(15), dueAt: ago(8),
        status: "open",
        nudges: [{ at: ago(3), text: "Hi Omar — friendly nudge on the 10x captions cost model. Anything blocking it?" }],
      },
      {
        id: "a4", direction: "theirs", personId: "marcus",
        what: "Three mock options for the creator profile header",
        source: "slack", sourceRef: "#design-crit", askedAt: ago(6), dueAt: inDays(1),
        status: "open", nudges: [],
      },
      {
        id: "a5", direction: "theirs", personId: "hannah",
        what: "Shortlist of five music-label partners for Q2",
        source: "email", sourceRef: "Re: Label partnerships", askedAt: ago(4), dueAt: inDays(6),
        status: "open", nudges: [],
      },
      {
        id: "a6", direction: "theirs", personId: "dev",
        what: "Readout of the comment-to-DM prompt experiment",
        source: "slack", sourceRef: "#growth", askedAt: ago(3), dueAt: inDays(4),
        status: "open", nudges: [],
      },
      {
        id: "a7", direction: "theirs", personId: "lena",
        what: "Policy draft v3 for AI content labels",
        source: "meeting", sourceRef: "T&S monthly", askedAt: ago(20), dueAt: ago(4),
        status: "delivered", deliveredAt: ago(2),
        nudges: [{ at: ago(5), text: "Hi Lena — checking in on the labels draft; happy to review a rough version." }],
      },
      {
        id: "a8", direction: "theirs", personId: "tomas",
        what: "Ten creators for the Friday spotlight",
        source: "slack", sourceRef: "#creator-programs", askedAt: ago(7), dueAt: ago(1),
        status: "delivered", deliveredAt: ago(1), nudges: [],
      },
      {
        id: "a9", direction: "mine", personId: "priya",
        what: "Written feedback on the Q1 platform roadmap doc",
        source: "meeting", sourceRef: "1:1 with Priya", askedAt: ago(3), dueAt: inDays(1),
        status: "open", nudges: [],
      },
      {
        id: "a10", direction: "mine", personId: "hannah",
        what: "Intro to the head of partnerships at a music label",
        source: "email", sourceRef: "Re: Label partnerships", askedAt: ago(5), dueAt: ago(1),
        status: "open", nudges: [],
      },
    ],
    meetings: [
      {
        id: "m1", title: "Q1 Roadmap Review", start: at(now, 0, 10), durationMin: 60,
        attendeeIds: ["priya", "marcus", "sofia"],
        preRead: { title: "Q1 Roadmap Proposal — Lumora Core (v4)", pages: 9, body: ROADMAP_PREREAD, receivedAt: ago(1) },
        demoOutcome: `Approved the cut list (desktop uploader, creator analytics phase 2, music sticker refresh).
Long debate on moving two engineers from Mix to AI captions. Decision: Priya owns it and will decide by Friday after checking the Android latency fix.
Jordan pushed hard on the 10x cost scenario — wants Omar's model before any launch commitment.
Agreed teen safety defaults stay locked, no slip.
Action items: Priya decides staffing by Friday; Omar sends the 10x cost model; Marcus brings header options to design crit.`,
      },
      {
        id: "m2", title: "Creator Payouts Sync", start: at(now, 0, 14), durationMin: 45,
        attendeeIds: ["tomas", "hannah", "dev"],
        preRead: { title: "Creator Payouts v2 — Options Memo", pages: 6, body: PAYOUTS_PREREAD, receivedAt: ago(0, 5) },
        demoOutcome: `Approved the Option C pilot but cut the budget to $900k and limited it to India first.
Main concern was the noisy sends-per-impression metric for small accounts; Sofia to propose a smoothed version.
Music creators are eligible; Hannah can tell the labels.
Action items: Tomás drafts pilot rules; Sofia proposes the smoothed metric; Hannah updates labels.`,
      },
      {
        id: "m3", title: "1:1 with Sofia", start: at(now, 0, 16, 30), durationMin: 30,
        attendeeIds: ["sofia"],
      },
      {
        id: "m4", title: "AI Captions Budget", start: at(now, 1, 9, 30), durationMin: 45,
        attendeeIds: ["omar", "priya"],
        preRead: { title: "Captions cost model (pending)", pages: 0, body: "" },
      },
      {
        id: "m5", title: "Trust & Safety Monthly", start: at(now, 1, 13), durationMin: 60,
        attendeeIds: ["lena", "sofia"],
        preRead: { title: "AI Content Labels — Policy Draft v3", pages: 7, body: LABELS_PREREAD, receivedAt: ago(1) },
        demoOutcome: `Approved v3 for March 1, conditional on lowering the false-positive rate on filtered photos below 2%.
Press line agreed: "Labels help people understand what they're seeing; creators can appeal."
Teen accounts always show labels — confirmed.
Action items: Lena owns the false-positive fix plan; comms replies to TechDaily.`,
      },
      { id: "m6", title: "Design Crit", start: at(now, 2, 11), durationMin: 60, attendeeIds: ["marcus"] },
      {
        id: "m7", title: "Growth Experiments Review", start: at(now, 3, 15), durationMin: 45,
        attendeeIds: ["dev", "sofia"],
        preRead: { title: "Experiment readout (pending)", pages: 0, body: "" },
      },
      {
        id: "m0", title: "Teen Safety Feature Review", start: at(now, -1, 15), durationMin: 45,
        attendeeIds: ["lena", "sofia"],
        preRead: { title: "Teen Safety Feature Review — Status Update", pages: 4, body: TEEN_PREREAD, receivedAt: ago(2) },
        briefing: {
          generatedAt: ago(1, 3), engine: "demo", lessonsUsed: 2,
          points: [
            { title: "Rollout ramps 5% → 50% → 100% over three weeks", why: "Sets the timeline you will be asked to approve." },
            { title: "Metrics: DM report rate, time spent, switch-back rate", why: "These decide whether the ramp continues." },
            { title: "Private-by-default is code complete", why: "No engineering blocker remains." },
          ],
          questions: ["What is the rollback trigger?"],
        },
        outcomeNotes: `Main debate was whether to migrate existing under-16 accounts to private. Decision: yes, migrate, despite the estimated 4% drop in public posts — Jordan made the call.
Parents will get a notification; Lena to draft copy.
Rollout ramp approved as proposed.
Action items: Lena drafts parent notification copy; Sofia sets up switch-back dashboard.`,
      },
    ],
    emails: [
      {
        id: "e1", fromId: "hannah", subject: "Label partnership — 20 minutes this week?",
        body: `Hi Jordan,

Two of the labels on our shortlist want to understand how music creators would be paid before they sign anything. Could we grab 20 minutes this week so I can walk you through their asks? Thursday afternoon or Friday morning work best for me.

Also, any update on the intro to the label head you mentioned? They keep asking.

Thanks!
Hannah`,
        receivedAt: ago(3, 2), important: true, status: "waiting",
      },
      {
        id: "e2", fromId: "omar", subject: "Captions budget — need your sign-off by Thursday",
        body: `Jordan,

Finance needs a sign-off on the AI captions inference budget by Thursday EOD to lock Q1. The base case is $310k/quarter. I'm still finishing the 10x scenario — should land tomorrow.

Can you confirm you're OK signing off on the base case now and revisiting at 10x?

Omar`,
        receivedAt: ago(1, 1), important: true, status: "waiting",
      },
      {
        id: "e3", fromId: "riley", subject: "Request for comment: AI content labels",
        body: `Hello Jordan,

I'm writing a piece on how social apps label AI-generated content. Would Lumora be willing to share how its upcoming labels will work, and whether teens will see them differently? My deadline is Friday.

Best,
Riley Park
TechDaily (fictional)`,
        receivedAt: ago(2, 4), important: true, status: "waiting",
      },
      {
        id: "e4", fromId: "tomas", subject: "Spotlight list for Friday 🎉",
        body: `Hey Jordan — sent over the ten creators for Friday's spotlight. Three are from Brazil, which fits the payouts pilot story nicely. No action needed unless you want swaps!

Tomás`,
        receivedAt: ago(1, 6), important: false, status: "waiting",
      },
      {
        id: "e5", fromId: "priya", subject: "Re: Roadmap — quick question on staffing",
        body: `Jordan, before tomorrow's review: if we move two engineers from Mix to captions, are you OK telling the Mix team directly, or should I? I'd rather it come from you given the +4% sends result they're proud of.

P.`,
        receivedAt: ago(0, 5), important: true, status: "waiting",
      },
    ],
    memory: [
      { id: "k1", loop: "email", text: "Keep replies under ~90 words; Jordan rarely writes more than four sentences.", learnedAt: ago(30), source: "Learned from 6 edited drafts", active: true },
      { id: "k2", loop: "email", text: "Open with the first name and an em dash (\"Hannah —\"); never \"I hope you're well\".", learnedAt: ago(24), source: "Learned from Re: Offsite agenda", active: true },
      { id: "k3", loop: "email", text: "Always end with a concrete next step: a time, an owner or a date.", learnedAt: ago(15), source: "Learned from Re: Captions cost", active: true },
      { id: "k4", loop: "email", text: "Sign off with \"– J\".", learnedAt: ago(13), source: "Learned from Re: Partner dinner", active: true },
      { id: "k5", loop: "briefing", text: "Lead with any decision that needs Jordan's call, then cost impact, then risks to teens.", learnedAt: ago(19), source: "Graded: Creator festival kickoff", active: true },
      { id: "k6", loop: "briefing", text: "Skip background and history sections; flag anything that moves a launch date or headcount.", learnedAt: ago(8), source: "Graded: Threads cross-post review", active: true },
      { id: "k7", loop: "roger", text: "Nudges are warm and short, mention the original ask date, and offer help unblocking.", learnedAt: ago(10), source: "Learned from nudge edits", active: true },
    ],
    tasks: [
      { id: "t1", title: "Write the Friday AMA answers", detail: "Pick five questions from this week's story replies.", priority: 35, createdAt: ago(1) },
    ],
    desk: {},
    events: [],
    briefingTrend: trendDates.map((d, i) => ({ date: ago(d), label: briefingTitles[i], value: briefingScores[i] })),
    draftTrend: trendDates.map((d, i) => ({ date: ago(d), label: draftTitles[i], value: draftKept[i] })),
    feedback: [],
    welcomed: false,
  };
}
