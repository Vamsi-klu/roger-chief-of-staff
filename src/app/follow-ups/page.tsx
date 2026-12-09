"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Avatar, Badge, Button, Card, EngineTag, PageHeader, Stat, TextArea, cx } from "@/components/ui";
import type { ExtractOut, NudgeOut } from "@/lib/ai-contract";
import { callAi } from "@/lib/ai";
import { useLessons, usePerson, useStore } from "@/lib/store";
import { daysBetween, firstName, relDays } from "@/lib/text";
import type { Ask, Engine } from "@/lib/types";

const SAMPLE_NOTES = `Notes — Creator Payouts Sync (sample, fictional)
- Tomás to draft the pilot rules by Friday.
- Sofia will propose a smoothed sends-per-impression metric next week.
- Hannah to update the two labels tomorrow.
- I'll send Omar the revised pilot budget by Thursday.`;

export default function FollowUpsPage() {
  return (
    <Suspense>
      <FollowUps />
    </Suspense>
  );
}

function FollowUps() {
  const { state } = useStore();
  const params = useSearchParams();
  const focusId = params.get("focus");
  const focusAsk = state.asks.find((a) => a.id === focusId);
  const [tab, setTab] = useState<"theirs" | "mine">(focusAsk?.direction ?? "theirs");
  const [showCapture, setShowCapture] = useState(params.get("capture") === "1");
  const now = new Date();

  const list = useMemo(() => {
    const rank = (a: Ask) => (a.status === "delivered" ? 1000 : -daysBetween(a.dueAt, new Date()));
    return state.asks.filter((a) => a.direction === tab).sort((a, b) => rank(a) - rank(b));
  }, [state.asks, tab]);

  const theirs = state.asks.filter((a) => a.direction === "theirs");
  const open = theirs.filter((a) => a.status === "open");
  const overdue = open.filter((a) => daysBetween(a.dueAt, now) > 0);
  const delivered = theirs.filter((a) => a.status === "delivered" && a.deliveredAt);
  const avgDays = delivered.length ? Math.round(delivered.reduce((s, a) => s + daysBetween(a.askedAt, a.deliveredAt!), 0) / delivered.length) : 0;
  const nudges = state.asks.reduce((s, a) => s + a.nudges.length, 0);

  return (
    <div className="rise">
      <PageHeader
        title="Follow-ups"
        subtitle="Roger keeps track of what you asked people for in meetings, email and Slack, and what you promised them. It tells you when to nudge, and writes the nudge for you."
        right={<Button onClick={() => setShowCapture((v) => !v)}>{showCapture ? "Hide capture" : "Capture asks from notes"}</Button>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Owed to you" value={open.length} hint="open asks" />
        <Stat label="Overdue" value={<span className={overdue.length ? "text-rose-600" : ""}>{overdue.length}</span>} hint="past their due date" />
        <Stat label="Avg. time to deliver" value={`${avgDays}d`} hint="from ask to delivery" />
        <Stat label="Nudges sent" value={nudges} hint="friendly reminders" />
      </div>

      {showCapture && <Capture onDone={() => setShowCapture(false)} />}

      <div className="mb-3 flex gap-1 rounded-xl bg-stone-200/60 p-1 text-[13.5px] w-fit" role="tablist">
        {(["theirs", "mine"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cx("cursor-pointer rounded-lg px-3 py-1.5 font-medium", tab === t ? "bg-white shadow-sm" : "text-muted hover:text-ink")}
          >
            {t === "theirs" ? `Owed to you (${state.asks.filter((a) => a.direction === "theirs" && a.status === "open").length})` : `You owe (${state.asks.filter((a) => a.direction === "mine" && a.status === "open").length})`}
          </button>
        ))}
      </div>

      <Card className="divide-y divide-line">
        {list.map((a) => (
          <AskRow key={a.id} ask={a} defaultOpen={a.id === focusId} />
        ))}
        {list.length === 0 && <div className="p-6 text-center text-muted">Nothing here yet.</div>}
      </Card>
    </div>
  );
}

function statusBadge(a: Ask) {
  if (a.status === "delivered") return <Badge tone="green">Delivered</Badge>;
  const d = daysBetween(a.dueAt, new Date());
  if (d > 0) return <Badge tone="red">{d}d overdue</Badge>;
  if (d >= -1) return <Badge tone="amber">Due {relDays(a.dueAt)}</Badge>;
  return <Badge>Due {relDays(a.dueAt)}</Badge>;
}

function AskRow({ ask, defaultOpen }: { ask: Ask; defaultOpen: boolean }) {
  const { state, update, logEvent, toast } = useStore();
  const person = usePerson();
  const lessons = useLessons();
  const p = person(ask.personId);
  const [open, setOpen] = useState(defaultOpen);
  const [draft, setDraft] = useState("");
  const [engine, setEngine] = useState<{ engine: Engine; note?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const now = new Date();

  useEffect(() => {
    if (defaultOpen) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [defaultOpen]);

  const draftNudge = async () => {
    setLoading(true);
    try {
      const res = await callAi<NudgeOut>("nudge", {
        me: state.me.name,
        person: { name: p.name, role: p.role },
        what: ask.what,
        source: ask.source,
        askedDaysAgo: daysBetween(ask.askedAt, now),
        overdueDays: Math.max(0, daysBetween(ask.dueAt, now)),
        priorNudges: ask.nudges.map((n) => n.text),
        lessons: lessons("roger"),
      });
      setDraft(res.data.message);
      setEngine({ engine: res.engine, note: res.note });
      logEvent("nudge_drafted", `Nudge for ${p.name}`, 3, { engine: res.engine });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const sendNudge = () => {
    update((s) => {
      s.asks.find((a) => a.id === ask.id)!.nudges.push({ at: new Date().toISOString(), text: draft });
      s.desk[`nudge:${ask.id}`] = { done: true };
    });
    logEvent("nudge_sent", `Nudged ${p.name}`, 0);
    setDraft("");
    toast(`Nudge to ${firstName(p.name)} recorded (simulated send — demo data)`);
  };

  const markDelivered = () => {
    update((s) => {
      const a = s.asks.find((x) => x.id === ask.id)!;
      a.status = "delivered";
      a.deliveredAt = new Date().toISOString();
    });
    logEvent(ask.direction === "mine" ? "promise_kept" : "ask_delivered", ask.what, 0);
    toast(ask.direction === "mine" ? "Promise kept ✓" : `Marked delivered by ${firstName(p.name)}`);
  };

  return (
    <div ref={ref} className={cx(open && "bg-stone-50/60")}>
      <button className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <Avatar person={p} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-medium">{ask.what}</div>
          <div className="mt-0.5 text-[12.5px] text-muted">
            {ask.direction === "theirs" ? p.name : `For ${p.name}`} · via {ask.source} ({ask.sourceRef}) · asked {relDays(ask.askedAt)}
            {ask.nudges.length > 0 && ` · nudged ${ask.nudges.length}×`}
          </div>
        </div>
        {statusBadge(ask)}
      </button>
      {open && (
        <div className="space-y-3 px-4 pb-4 pl-15">
          {ask.nudges.length > 0 && (
            <div className="space-y-1.5">
              {ask.nudges.map((n, i) => (
                <div key={i} className="rounded-lg border border-line bg-white px-3 py-2 text-[13px]">
                  <span className="text-muted">Nudged {relDays(n.at)}:</span> {n.text}
                </div>
              ))}
            </div>
          )}
          {ask.status === "open" && ask.direction === "theirs" && (
            <>
              {draft ? (
                <div className="space-y-2">
                  <TextArea rows={4} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Nudge message" />
                  <div className="flex items-center justify-between">
                    {engine && <EngineTag engine={engine.engine} note={engine.note} />}
                    <div className="flex gap-2">
                      <Button variant="ghost" onClick={() => setDraft("")}>Discard</Button>
                      <Button variant="primary" onClick={sendNudge} disabled={!draft.trim()}>Send nudge</Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" onClick={draftNudge} loading={loading}>{loading ? "Writing…" : "Draft nudge"}</Button>
                  <Button onClick={markDelivered}>Mark delivered</Button>
                </div>
              )}
            </>
          )}
          {ask.status === "open" && ask.direction === "mine" && (
            <div className="flex items-center gap-3">
              <Button variant="primary" onClick={markDelivered}>I sent it</Button>
              <span className="text-[12.5px] text-muted">{firstName(p.name)} is waiting. Roger keeps this at the top of your desk until it&apos;s done.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Capture({ onDone }: { onDone: () => void }) {
  const { state, update, logEvent, toast } = useStore();
  const [notes, setNotes] = useState(SAMPLE_NOTES);
  const [items, setItems] = useState<(ExtractOut["items"][number] & { keep: boolean })[] | null>(null);
  const [engine, setEngine] = useState<{ engine: Engine; note?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const extract = async () => {
    setLoading(true);
    try {
      const res = await callAi<ExtractOut>("extract", { notes, people: state.people.map((p) => p.name), me: state.me.name });
      setItems(res.data.items.map((i) => ({ ...i, keep: true })));
      setEngine({ engine: res.engine, note: res.note });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const add = () => {
    const kept = (items ?? []).filter((i) => i.keep);
    update((s) => {
      for (const i of kept) {
        const p = s.people.find((x) => x.name.toLowerCase() === i.personName.toLowerCase() || x.name.split(" ")[0].toLowerCase() === i.personName.toLowerCase());
        s.asks.unshift({
          id: crypto.randomUUID(),
          direction: i.direction,
          personId: p?.id ?? s.people[0].id,
          what: i.what,
          source: "meeting",
          sourceRef: "Captured notes",
          askedAt: new Date().toISOString(),
          dueAt: new Date(Date.now() + i.dueInDays * 86_400_000).toISOString(),
          status: "open",
          nudges: [],
        });
      }
    });
    logEvent("asks_captured", `Captured ${kept.length} asks`, kept.length * 2, engine ? { engine: engine.engine } : undefined);
    toast(`Added ${kept.length} item${kept.length === 1 ? "" : "s"} to Follow-ups`);
    onDone();
  };

  return (
    <Card className="rise mb-6 p-5">
      <div className="mb-2 text-[14px] font-medium">Paste meeting notes, an email or a Slack thread</div>
      <TextArea rows={6} value={notes} onChange={(e) => setNotes(e.target.value)} aria-label="Notes to capture asks from" />
      <div className="mt-3 flex items-center justify-between">
        <span className="text-[12px] text-muted">Sample notes are fictional test data.</span>
        <Button variant="primary" onClick={extract} loading={loading} disabled={notes.trim().length < 5}>
          {loading ? "Reading…" : "Find asks & promises"}
        </Button>
      </div>
      {items && (
        <div className="mt-4 space-y-2 border-t border-line pt-4">
          {items.length === 0 && <div className="text-[13.5px] text-muted">No clear asks found. Try lines like &quot;Priya to send X by Friday&quot;.</div>}
          {items.map((i, n) => (
            <label key={n} className="flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-white px-3 py-2 text-[13.5px]">
              <input type="checkbox" checked={i.keep} onChange={(e) => setItems((xs) => xs!.map((x, k) => (k === n ? { ...x, keep: e.target.checked } : x)))} />
              <Badge tone={i.direction === "theirs" ? "indigo" : "amber"}>{i.direction === "theirs" ? `${i.personName} owes you` : `You owe ${i.personName}`}</Badge>
              <span className="flex-1">{i.what}</span>
              <span className="text-[12px] text-muted">due in {i.dueInDays}d</span>
            </label>
          ))}
          {items.length > 0 && (
            <div className="flex items-center justify-between pt-1">
              {engine && <EngineTag engine={engine.engine} note={engine.note} />}
              <Button variant="primary" onClick={add} disabled={!items.some((i) => i.keep)}>
                Add {items.filter((i) => i.keep).length} to Follow-ups
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
