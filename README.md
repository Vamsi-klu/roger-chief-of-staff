# Roger: your AI chief of staff

Roger is the agent. It's a hackathon MVP inspired by how Adam Mosseri describes running Instagram with AI: a single **desk** that shows the most important thing to do next, plus **loops** that let the AI learn from your corrections instead of staying "the average of the internet".

> **All data is fictional test data.** "Lumora", Jordan Ellis and every person, email, meeting and document are made up. No real data is used or stored. Each visitor gets a private sandbox in their own browser (localStorage).

## What it does

| Screen | Idea from the interview | What you can do |
|---|---|---|
| **Desk** | "The thing I'm focused on, then the list" | One prioritised list built from every source. Do it, snooze it, or mark it done. A week strip shows heavy and light days and which pre-reads have arrived. |
| **Follow-ups** | "Roger" tracks what you asked people for | Lists what people owe you and what you owe them. Shows what's overdue, writes a nudge for you, and turns pasted meeting notes into tracked asks. |
| **Briefings** | Briefing loop that grades itself | Turns a pre-read into the 3–4 things not to miss. After the meeting, grades itself against the notes and saves what it learned. |
| **Inbox** | Email draft loop | Writes drafts in your voice and never sends anything itself. When you edit and send, it compares its draft with what you actually sent and learns style rules. |
| **Memory** | Custodian (shared memory) | One memory that every loop reads and writes. You can switch items off, delete them, add your own, or export them as JSON. |
| **Impact** | Measure impact, not activity | Shows time saved, loops closed, people unblocked, a learning curve for each loop, and your 1–5 feedback. |

## AI engine

- With `ANTHROPIC_API_KEY` set, every loop calls **Claude Opus 5.5** (`claude-opus-5-5`) with structured outputs (zod schemas) and server-side refusal fallbacks.
- Without a key, a deterministic **demo engine** answers, so the MVP always works. The sidebar shows which engine is live.
- Each visitor gets 40 Claude calls per 10 minutes (set with `ROGER_CLAUDE_CALLS_PER_10MIN`). After that, the demo engine answers.

## Traction measurement

- Every meaningful action, such as `briefing_generated`, `nudge_sent`, `email_sent` or `feedback`, fires a Vercel Web Analytics custom event. Custom events need a Vercel Pro plan; page views work on every plan.
- The same events are also logged as anonymous JSON lines (`kind: "roger_event"`) to the server's runtime logs. They carry only the event name, minutes saved, rating, engine and a random session id. No demo text, names or emails.

## Run locally

```bash
npm install
npm run dev            # http://localhost:3000
```

Optional, to use Claude instead of the demo engine:

```bash
export ANTHROPIC_API_KEY=...   # or put it in .env.local
```

## Deploy to Vercel

The Vercel project `roger-chief-of-staff` is connected to this repository: every push to `main` deploys to https://roger-chief-of-staff.vercel.app, and other branches get preview URLs.

To set it up from scratch:

1. Import the project in Vercel (framework: Next.js).
2. Add the `ANTHROPIC_API_KEY` environment variable. It's optional: without it, the demo engine runs.
3. Turn on **Web Analytics** in the project's Analytics tab.

## Light and dark theme

The sun/moon switch at the top of the sidebar toggles the theme. The choice is saved in the browser, and first visits follow the device setting. An inline script in `<head>` applies it before first paint, so dark mode never flashes white. Colors live in `src/app/globals.css`: semantic tokens (`--panel`, `--ink`, `--muted`, ...) plus dark re-mappings of the Tailwind palette tints, so components need no `dark:` classes.

## 3-minute demo script

1. **Desk:** "Do this now" is the top-ranked item. The week strip shows today is a heavy day.
2. **Briefings → Q1 Roadmap Review:** generate the briefing, then click "Meeting happened → grade it". Sample notes are pre-filled. Grade it and watch new preferences appear in Memory.
3. **Follow-ups → Priya (5 days overdue):** draft a nudge and send it. Then "Capture asks from notes" to turn meeting notes into tracked asks.
4. **Inbox → Hannah:** draft a reply, edit it (shorten it, change the sign-off), then send. Roger shows how much of its draft you kept and what it learned.
5. **Impact:** time saved this session, the weekly projection, the learning curves, and the feedback form.
