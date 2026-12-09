"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Avatar, Button, Card, EngineTag, PageHeader, SectionLabel, Stars, TextArea, TrendChart, cx } from "@/components/ui";
import type { BriefingOut, GradeOut } from "@/lib/ai-contract";
import { callAi } from "@/lib/ai";
import { useLessons, usePerson, useStore } from "@/lib/store";
import { dayLabel, daysBetween, timeOfDay } from "@/lib/text";
import type { Meeting } from "@/lib/types";

export default function BriefingsPage() {
  return (
    <Suspense>
      <Briefings />
    </Suspense>
  );
}

function Briefings() {
  const { state } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const now = new Date();
  const sorted = [...state.meetings].sort((a, b) => a.start.localeCompare(b.start));
  const upcoming = sorted.filter((m) => new Date(m.start).getTime() + m.durationMin * 60_000 > now.getTime());
  const past = sorted.filter((m) => !upcoming.includes(m)).reverse();
  const selectedId = params.get("focus") ?? upcoming.find((m) => m.preRead?.receivedAt)?.id ?? sorted[0]?.id;
  const selected = state.meetings.find((m) => m.id === selectedId);

  const trend = state.briefingTrend.map((t) => ({ ...t, live: t.date > state.seededAt }));
  const first = trend[0]?.value ?? 0;
  const lastFew = trend.slice(-3);
  const recentAvg = lastFew.reduce((s, t) => s + t.value, 0) / Math.max(1, lastFew.length);

  return (
    <div className="rise">
      <PageHeader
        title="Briefings"
        subtitle="Before each meeting, Roger reads the pre-read and gives you the 3–4 things not to miss. After the meeting it grades its own briefing against what was actually discussed, and learns what you care about."
      />
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className="space-y-5">
          <MeetingList title="Upcoming" meetings={upcoming} selectedId={selectedId} onPick={(id) => router.replace(`/briefings?focus=${id}`, { scroll: false })} />
          <MeetingList title="Past" meetings={past} selectedId={selectedId} onPick={(id) => router.replace(`/briefings?focus=${id}`, { scroll: false })} />
        </div>
        <div className="min-w-0 space-y-6">
          {selected && <MeetingDetail key={selected.id} meeting={selected} />}
          <Card className="p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="text-[14px] font-semibold">Briefing quality is improving</div>
                <div className="text-[12.5px] text-muted">Self-grade after each meeting (1–5). Green dots are grades from your session.</div>
              </div>
              <div className="text-[13px]">
                <span className="text-muted">first </span>
                <b>{first}/5</b>
                <span className="text-muted"> → recent avg </span>
                <b>{recentAvg.toFixed(1)}/5</b>
              </div>
            </div>
            <div className="mt-3">
              <TrendChart points={trend} min={1} max={5} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MeetingList({ title, meetings, selectedId, onPick }: { title: string; meetings: Meeting[]; selectedId?: string; onPick: (id: string) => void }) {
  const now = new Date();
  return (
    <div>
      <SectionLabel>{title}</SectionLabel>
      <Card className="divide-y divide-line overflow-hidden">
        {meetings.map((m) => {
          const d = daysBetween(now, m.start);
          return (
            <button
              key={m.id}
              onClick={() => onPick(m.id)}
              className={cx("block w-full cursor-pointer px-3.5 py-2.5 text-left hover:bg-stone-50", m.id === selectedId && "bg-accent-soft hover:bg-accent-soft")}
              aria-current={m.id === selectedId}
            >
              <div className="flex items-center justify-between gap-2 text-[11.5px] text-muted">
                <span>
                  {d === 0 ? "Today" : d === 1 ? "Tomorrow" : d === -1 ? "Yesterday" : dayLabel(m.start)} · {timeOfDay(m.start)}
                </span>
                {m.grade ? <span>★ {m.grade.score}</span> : m.briefing ? <span className="text-emerald-600">briefed</span> : null}
              </div>
              <div className="mt-0.5 text-[13.5px] font-medium">{m.title}</div>
            </button>
          );
        })}
      </Card>
    </div>
  );
}

function MeetingDetail({ meeting: m }: { meeting: Meeting }) {
  const { update, logEvent, toast } = useStore();
  const person = usePerson();
  const lessons = useLessons();
  const [showDoc, setShowDoc] = useState(false);
  const [loading, setLoading] = useState<"brief" | "grade" | null>(null);
  const [note, setNote] = useState<{ engine: "claude" | "demo"; note?: string } | null>(null);
  const [showOutcome, setShowOutcome] = useState(() => new Date(m.start).getTime() + m.durationMin * 60_000 < Date.now() || Boolean(m.outcomeNotes));
  const [notes, setNotes] = useState(m.outcomeNotes ?? m.demoOutcome ?? "");
  const briefingLessons = lessons("briefing");

  const generate = async () => {
    if (!m.preRead?.body) return;
    setLoading("brief");
    try {
      const res = await callAi<BriefingOut>("briefing", {
        meetingTitle: m.title,
        attendees: m.attendeeIds.map((id) => `${person(id).name} (${person(id).role})`),
        document: m.preRead.body,
        lessons: briefingLessons,
      });
      update((s) => {
        const mm = s.meetings.find((x) => x.id === m.id)!;
        mm.briefing = { ...res.data, generatedAt: new Date().toISOString(), engine: res.engine, lessonsUsed: briefingLessons.length };
        delete mm.grade;
      });
      setNote({ engine: res.engine, note: res.note });
      logEvent("briefing_generated", `Briefing: ${m.title}`, Math.min(25, Math.max(8, m.preRead.pages * 2)), { engine: res.engine });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(null);
    }
  };

  const grade = async () => {
    if (!m.briefing) return;
    setLoading("grade");
    try {
      const res = await callAi<GradeOut>("grade", {
        meetingTitle: m.title,
        briefing: { points: m.briefing.points, questions: m.briefing.questions },
        notes,
        lessons: briefingLessons,
      });
      const score = Math.max(1, Math.min(5, Math.round(res.data.score)));
      update((s) => {
        const mm = s.meetings.find((x) => x.id === m.id)!;
        mm.outcomeNotes = notes;
        mm.grade = { ...res.data, score, gradedAt: new Date().toISOString(), engine: res.engine };
        s.briefingTrend.push({ date: new Date().toISOString(), label: m.title, value: score });
        for (const l of res.data.lessons) {
          s.memory.unshift({ id: crypto.randomUUID(), loop: "briefing", text: l, learnedAt: new Date().toISOString(), source: `Graded: ${m.title}`, active: true });
        }
        s.desk[`grade:${m.id}`] = { done: true };
      });
      setNote({ engine: res.engine, note: res.note });
      logEvent("briefing_graded", `Graded: ${m.title}`, 2, { engine: res.engine });
      if (res.data.lessons.length) toast(`Learned ${res.data.lessons.length} new preference${res.data.lessons.length > 1 ? "s" : ""} for future briefings`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(null);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[12.5px] text-muted">
            {dayLabel(m.start)} · {timeOfDay(m.start)} · {m.durationMin} min
          </div>
          <h2 className="mt-0.5 text-[20px] font-semibold tracking-tight">{m.title}</h2>
        </div>
        <div className="flex -space-x-1.5">
          {m.attendeeIds.map((id) => (
            <span key={id} className="rounded-full ring-2 ring-panel">
              <Avatar person={person(id)} size={28} />
            </span>
          ))}
        </div>
      </div>

      {/* Pre-read */}
      <div className="mt-5 rounded-xl border border-line bg-stone-50/70 p-4">
        {m.preRead?.receivedAt ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 truncate text-[14px] font-medium">
                  <svg viewBox="0 0 16 16" className="size-4 shrink-0 fill-none stroke-current text-muted" strokeWidth="1.4" aria-hidden>
                    <path d="M4 1.5h5l3.5 3.5v9.5h-8.5z M9 1.5V5h3.5 M6 8.5h4.5 M6 11h4.5" />
                  </svg>
                  {m.preRead.title}
                </div>
                <div className="text-[12px] text-muted">{m.preRead.pages} pages · fictional test document</div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setShowDoc((v) => !v)}>{showDoc ? "Hide" : "Read full doc"}</Button>
            </div>
            {showDoc && <pre className="mt-3 max-h-80 overflow-auto font-sans text-[13px] leading-relaxed whitespace-pre-wrap text-stone-700">{m.preRead.body}</pre>}
          </>
        ) : m.preRead ? (
          <div className="flex items-center justify-between gap-2 text-[13.5px]">
            <span className="text-muted">Pre-read hasn&apos;t arrived yet.</span>
            <Link href="/follow-ups"><Button size="sm">Track it in Follow-ups</Button></Link>
          </div>
        ) : (
          <div className="text-[13.5px] text-muted">No pre-read for this meeting. For a 1:1, a quick message is enough context.</div>
        )}
      </div>

      {/* Briefing */}
      {m.preRead?.receivedAt && (
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <SectionLabel>Briefing — don&apos;t miss these</SectionLabel>
            {m.briefing && <EngineTag engine={note?.engine ?? m.briefing.engine} note={note?.note} />}
          </div>
          {m.briefing ? (
            <div className="space-y-2.5">
              {m.briefing.points.map((p, i) => {
                const hit = m.grade?.covered.includes(i);
                return (
                  <div key={i} className={cx("flex gap-3 rounded-xl border p-3.5", m.grade ? (hit ? "border-emerald-200 bg-emerald-50/50" : "border-line bg-panel opacity-70") : "border-line bg-panel")}>
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[12px] font-semibold text-accent-ink">{m.grade ? (hit ? "✓" : "–") : i + 1}</span>
                    <div>
                      <div className="text-[14px] font-medium leading-snug">{p.title}</div>
                      <div className="mt-0.5 text-[13px] text-muted">{p.why}</div>
                    </div>
                  </div>
                );
              })}
              {m.briefing.questions.length > 0 && (
                <div className="rounded-xl bg-accent-soft/60 p-3.5 text-[13.5px]">
                  <div className="mb-1 font-medium text-indigo-900">Questions to ask</div>
                  <ul className="list-disc space-y-0.5 pl-5 text-indigo-950/80">
                    {m.briefing.questions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[12px] text-muted">Used {m.briefing.lessonsUsed} learned preferences</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={generate} loading={loading === "brief"}>Regenerate</Button>
                  {!showOutcome && <Button size="sm" onClick={() => setShowOutcome(true)}>Meeting happened → grade it</Button>}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-indigo-200 p-4">
              <Button variant="primary" onClick={generate} loading={loading === "brief"}>
                {loading === "brief" ? "Reading the pre-read…" : "Generate briefing"}
              </Button>
              <span className="text-[13px] text-muted">Uses {briefingLessons.length} preferences learned from past meetings.</span>
            </div>
          )}
        </div>
      )}

      {/* Close the loop */}
      {m.briefing && showOutcome && (
        <div className="mt-6 border-t border-line pt-5">
          <SectionLabel>Close the loop — what actually happened?</SectionLabel>
          {m.grade ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Stars value={m.grade.score} />
                <span className="text-[14px] font-medium">Briefing scored {m.grade.score}/5</span>
                <span className="text-[12.5px] text-muted">
                  covered {m.grade.covered.length} of {m.briefing.points.length} points
                </span>
              </div>
              {m.grade.missed.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[13.5px]">
                  <div className="mb-1 font-medium text-amber-900">What the briefing missed</div>
                  <ul className="list-disc space-y-0.5 pl-5 text-amber-950/80">
                    {m.grade.missed.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              )}
              {m.grade.lessons.length > 0 && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-[13.5px]">
                  <div className="mb-1 font-medium text-emerald-900">Learned for next time → saved to Memory</div>
                  <ul className="list-disc space-y-0.5 pl-5 text-emerald-950/80">
                    {m.grade.lessons.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => update((s) => { delete s.meetings.find((x) => x.id === m.id)!.grade; })}>Re-grade</Button>
                <Link href="/memory"><Button size="sm">Open Memory</Button></Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <TextArea rows={6} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Paste the meeting notes, action items or your own notes…" aria-label="Meeting outcome notes" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] text-muted">{m.demoOutcome && !m.outcomeNotes ? "Pre-filled with sample notes (fictional) so you can try the loop." : "Roger compares these with its briefing."}</span>
                <Button variant="primary" onClick={grade} loading={loading === "grade"} disabled={notes.trim().length < 10}>
                  {loading === "grade" ? "Grading…" : "Grade & learn"}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
