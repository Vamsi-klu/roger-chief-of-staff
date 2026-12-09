"use client";

import { useState } from "react";
import { Button, Card, PageHeader, SectionLabel, Stat, TextArea, TrendChart, cx } from "@/components/ui";
import { useStore } from "@/lib/store";
import { relDays } from "@/lib/text";

// Typical weekly volume for a leader like the demo persona, used to turn the
// per-action savings measured in this session into a weekly projection.
const WEEKLY = { briefing_generated: 12, email_sent: 35, nudge_drafted: 10, asks_captured: 6 } as const;

export default function ImpactPage() {
  const { state, logEvent } = useStore();
  const ev = state.events;
  const count = (t: string) => ev.filter((e) => e.type === t).length;
  const minutes = ev.reduce((s, e) => s + e.minutesSaved, 0);
  const loopsClosed = count("briefing_graded") + count("email_sent");
  const unblocked = count("nudge_sent") + count("promise_kept") + count("ask_delivered");
  const aiActions = ev.filter((e) => e.minutesSaved > 0).length;

  const avg = (t: string, fallback: number) => {
    const xs = ev.filter((e) => e.type === t);
    return xs.length ? xs.reduce((s, e) => s + e.minutesSaved, 0) / xs.length : fallback;
  };
  const weeklyMinutes =
    WEEKLY.briefing_generated * avg("briefing_generated", 18) +
    WEEKLY.email_sent * avg("email_sent", 5) +
    WEEKLY.nudge_drafted * avg("nudge_drafted", 3) +
    WEEKLY.asks_captured * avg("asks_captured", 6);

  const btrend = state.briefingTrend.map((t) => ({ ...t, live: t.date > state.seededAt }));
  const dtrend = state.draftTrend.map((t) => ({ ...t, live: t.date > state.seededAt }));

  return (
    <div className="rise">
      <PageHeader
        title="Impact"
        subtitle="Is Roger actually helping? Time saved and actions taken in your session, the learning curves of each loop, and your feedback."
      />

      <SectionLabel>Your session (live)</SectionLabel>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Time saved" value={`${minutes} min`} hint="estimated from the actions below" />
        <Stat label="AI assists" value={aiActions} hint="briefings, drafts, nudges, captures" />
        <Stat label="Loops closed" value={loopsClosed} hint="graded briefings + edited drafts" />
        <Stat label="People unblocked" value={unblocked} hint="nudges sent, promises kept" />
      </div>

      <Card className="mb-6 flex flex-wrap items-center justify-between gap-4 bg-linear-to-r from-accent-soft to-panel p-5">
        <div>
          <div className="text-[13px] text-muted">Projected for a typical week</div>
          <div className="text-[28px] font-semibold tracking-tight text-indigo-900">≈ {(weeklyMinutes / 60).toFixed(1)} hours saved</div>
          <div className="mt-0.5 text-[12.5px] text-muted">
            Assumes {WEEKLY.briefing_generated} briefings, {WEEKLY.email_sent} replies, {WEEKLY.nudge_drafted} nudges and {WEEKLY.asks_captured} note captures a week, at the savings measured in your session.
          </div>
        </div>
      </Card>

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <div className="text-[14px] font-semibold">Briefing self-grade (1–5)</div>
          <div className="mb-2 text-[12.5px] text-muted">From useless to useful in about six weeks</div>
          <TrendChart points={btrend} min={1} max={5} height={110} />
        </Card>
        <Card className="p-5">
          <div className="text-[14px] font-semibold">Draft kept when sending</div>
          <div className="mb-2 text-[12.5px] text-muted">The less you rewrite, the more time it saves</div>
          <TrendChart points={dtrend} min={0} max={100} format={(v) => `${v}%`} height={110} />
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <div>
          <SectionLabel>Activity · {ev.length}</SectionLabel>
          <Card className="divide-y divide-line">
            {ev.slice(0, 25).map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13.5px]">
                <span className="truncate">{e.label}</span>
                <span className="shrink-0 text-[12px] text-muted">
                  {e.minutesSaved > 0 && <b className="mr-2 font-medium text-emerald-700">+{e.minutesSaved} min</b>}
                  {relDays(e.at)}
                </span>
              </div>
            ))}
            {ev.length === 0 && <div className="px-4 py-6 text-center text-[13.5px] text-muted">No activity yet. Try the demo tour on the Desk.</div>}
          </Card>
        </div>
        <div className="space-y-6">
          <Feedback onRate={(rating) => logEvent("feedback", `Rated Roger ${rating}/5`, 0, { rating })} />
          <Card className="p-4 text-[12.5px] leading-relaxed text-muted">
            <div className="mb-1 text-[13px] font-medium text-ink">How we measure traction</div>
            Every action sends an anonymous event (its name, minutes saved, rating) to Vercel Web Analytics and to the server logs. No names, emails or text from the demo data are sent. Your data and edits stay in this browser.
          </Card>
        </div>
      </div>
    </div>
  );
}

function Feedback({ onRate }: { onRate: (n: number) => void }) {
  const { state, update, toast } = useStore();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const last = state.feedback[0];
  const submit = () => {
    update((s) => {
      s.feedback.unshift({ at: new Date().toISOString(), rating, comment });
    });
    onRate(rating);
    toast("Thanks — feedback recorded");
    setRating(0);
    setComment("");
  };
  return (
    <Card className="p-4">
      <div className="text-[14px] font-medium">How useful was Roger today?</div>
      <div className="mt-2 flex gap-1.5" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            role="radio"
            aria-checked={rating === n}
            onClick={() => setRating(n)}
            className={cx("size-9 cursor-pointer rounded-lg border text-[14px] font-medium", rating >= n ? "border-indigo-300 bg-accent-soft text-indigo-800" : "border-line bg-panel text-muted hover:bg-stone-50")}
          >
            {n}
          </button>
        ))}
      </div>
      <TextArea rows={2} className="mt-2" placeholder="What would make it more useful? (stays in this browser)" value={comment} onChange={(e) => setComment(e.target.value)} aria-label="Comment" />
      <div className="mt-2 flex items-center justify-between">
        <span className="text-[12px] text-muted">{last ? `Last: ${last.rating}/5 ${relDays(last.at)}` : ""}</span>
        <Button size="sm" variant="primary" disabled={!rating} onClick={submit}>Send</Button>
      </div>
    </Card>
  );
}
