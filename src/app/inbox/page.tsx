"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Avatar, Badge, Button, Card, EngineTag, PageHeader, SectionLabel, TextArea, TrendChart, cx } from "@/components/ui";
import type { DraftOut, LearnOut } from "@/lib/ai-contract";
import { callAi } from "@/lib/ai";
import { useLessons, usePerson, useStore } from "@/lib/store";
import { daysBetween, firstName, percentKept, relDays } from "@/lib/text";
import type { Email, Engine } from "@/lib/types";

export default function InboxPage() {
  return (
    <Suspense>
      <Inbox />
    </Suspense>
  );
}

function Inbox() {
  const { state } = useStore();
  const person = usePerson();
  const params = useSearchParams();
  const router = useRouter();
  const now = new Date();
  const emails = [...state.emails].sort((a, b) => {
    if (a.status !== b.status) return a.status === "waiting" ? -1 : 1;
    if (a.important !== b.important) return a.important ? -1 : 1;
    return a.receivedAt.localeCompare(b.receivedAt);
  });
  const selectedId = params.get("focus") ?? emails[0]?.id;
  const selected = state.emails.find((e) => e.id === selectedId);

  const trend = state.draftTrend.map((t) => ({ ...t, live: t.date > state.seededAt }));
  const last = trend.at(-1)?.value ?? 0;

  return (
    <div className="rise">
      <PageHeader
        title="Inbox"
        subtitle="Roger drafts replies into your drafts folder and never sends anything itself. When you edit and send, it compares its draft with what you actually sent and learns your tone, length and habits."
      />
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <div>
          <SectionLabel>Waiting on you</SectionLabel>
          <Card className="divide-y divide-line overflow-hidden">
            {emails.map((e) => {
              const waited = daysBetween(e.receivedAt, now);
              const from = person(e.fromId);
              return (
                <button
                  key={e.id}
                  onClick={() => router.replace(`/inbox?focus=${e.id}`, { scroll: false })}
                  className={cx("flex w-full cursor-pointer gap-3 px-3.5 py-3 text-left hover:bg-stone-50", e.id === selectedId && "bg-accent-soft hover:bg-accent-soft", e.status === "replied" && "opacity-60")}
                  aria-current={e.id === selectedId}
                >
                  <Avatar person={from} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13.5px] font-medium">{from.name}</span>
                      <span className="shrink-0 text-[11px] text-muted">{relDays(e.receivedAt)}</span>
                    </div>
                    <div className="truncate text-[13px]">{e.subject}</div>
                    <div className="mt-1 flex gap-1">
                      {e.status === "replied" ? (
                        <Badge tone="green">Replied</Badge>
                      ) : (
                        <>
                          {e.important && waited >= 2 && <Badge tone="red">Waiting {waited}d</Badge>}
                          {e.important && waited < 2 && <Badge tone="amber">Important</Badge>}
                          {e.draft && <Badge tone="indigo">Draft ready</Badge>}
                        </>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </Card>
        </div>
        <div className="min-w-0 space-y-6">
          {selected && <EmailDetail key={selected.id} email={selected} />}
          <Card className="p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="text-[14px] font-semibold">Drafts sound more like you every week</div>
                <div className="text-[12.5px] text-muted">Share of each AI draft you kept when sending. Green dots are from your session.</div>
              </div>
              <div className="text-[13px]">
                <span className="text-muted">from </span>
                <b>{trend[0]?.value}%</b>
                <span className="text-muted"> to </span>
                <b>{last}%</b>
              </div>
            </div>
            <div className="mt-3">
              <TrendChart points={trend} min={0} max={100} format={(v) => `${v}%`} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function EmailDetail({ email: e }: { email: Email }) {
  const { state, update, logEvent, toast } = useStore();
  const person = usePerson();
  const lessons = useLessons();
  const from = person(e.fromId);
  const [mine, setMine] = useState(e.draft?.text ?? "");
  const [loading, setLoading] = useState<"draft" | "send" | null>(null);
  const [engine, setEngine] = useState<{ engine: Engine; note?: string } | null>(e.draft ? { engine: e.draft.engine } : null);
  const styleRules = lessons("email");

  const draft = async () => {
    setLoading("draft");
    try {
      const res = await callAi<DraftOut>("draft", {
        me: state.me.name,
        from: { name: from.name, role: from.role },
        subject: e.subject,
        body: e.body,
        lessons: styleRules,
      });
      update((s) => {
        s.emails.find((x) => x.id === e.id)!.draft = { text: res.data.draft, generatedAt: new Date().toISOString(), engine: res.engine, lessonsUsed: styleRules.length };
      });
      setMine(res.data.draft);
      setEngine({ engine: res.engine, note: res.note });
      logEvent("draft_generated", `Draft: ${e.subject}`, 0, { engine: res.engine });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(null);
    }
  };

  const send = async () => {
    if (!e.draft) return;
    setLoading("send");
    const kept = percentKept(e.draft.text, mine);
    let learned: string[] = [];
    try {
      const res = await callAi<LearnOut>("learn", { subject: e.subject, original: e.body, draft: e.draft.text, sent: mine, lessons: styleRules });
      learned = res.data.lessons;
    } catch {
      /* learning is best effort; the send still goes through */
    }
    update((s) => {
      const em = s.emails.find((x) => x.id === e.id)!;
      em.status = "replied";
      em.sent = { text: mine, sentAt: new Date().toISOString(), kept, lessons: learned };
      s.draftTrend.push({ date: new Date().toISOString(), label: `Re: ${e.subject}`, value: kept });
      for (const l of learned) {
        s.memory.unshift({ id: crypto.randomUUID(), loop: "email", text: l, learnedAt: new Date().toISOString(), source: `Learned from Re: ${e.subject}`, active: true });
      }
      s.desk[`reply:${e.id}`] = { done: true };
    });
    logEvent("email_sent", `Replied: ${e.subject}`, Math.round((6 * kept) / 100) + 1);
    toast(
      learned.length
        ? `Sent (simulated). Learned ${learned.length} new style rule${learned.length > 1 ? "s" : ""}.`
        : kept >= 80
          ? "Sent (simulated). The draft was already in your voice."
          : "Sent (simulated). Nothing new to learn from this edit.",
    );
    setLoading(null);
  };

  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <Avatar person={from} size={36} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[14px] font-medium">
              {from.name} <span className="font-normal text-muted">· {from.role}</span>
            </span>
            <span className="text-[12px] text-muted">{new Date(e.receivedAt).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })}</span>
          </div>
          <h2 className="mt-0.5 text-[18px] font-semibold tracking-tight">{e.subject}</h2>
        </div>
      </div>
      <pre className="mt-4 rounded-xl bg-stone-50/80 p-4 font-sans text-[14px] leading-relaxed whitespace-pre-wrap text-stone-800">{e.body}</pre>

      <div className="mt-5">
        {e.status === "replied" && e.sent ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="green">Sent (simulated)</Badge>
              <span className="text-[13px] text-muted">You kept {e.sent.kept}% of Roger&apos;s draft.</span>
            </div>
            <pre className="rounded-xl border border-line bg-white p-4 font-sans text-[14px] leading-relaxed whitespace-pre-wrap">{e.sent.text}</pre>
            {e.sent.lessons.length > 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-[13.5px]">
                <div className="mb-1 font-medium text-emerald-900">Learned from your edits → saved to Memory</div>
                <ul className="list-disc space-y-0.5 pl-5 text-emerald-950/80">
                  {e.sent.lessons.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
                <Link href="/memory" className="mt-2 inline-block text-[12.5px] font-medium text-emerald-800 underline">Review in Memory</Link>
              </div>
            ) : (
              <div className="text-[13px] text-muted">{e.sent.kept >= 80 ? "The draft was already in your voice, so there's nothing new to learn." : "No new rules: Roger already knows the preferences behind these edits."}</div>
            )}
          </div>
        ) : e.draft ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <SectionLabel>Your reply — edit freely, Roger learns from the difference</SectionLabel>
              {engine && <EngineTag engine={engine.engine} note={engine.note} />}
            </div>
            <TextArea rows={9} value={mine} onChange={(ev) => setMine(ev.target.value)} aria-label="Reply" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] text-muted">
                {mine === e.draft.text ? `Untouched AI draft · used ${e.draft.lessonsUsed} style rules` : `You've changed it · ${percentKept(e.draft.text, mine)}% of the draft kept`}
              </span>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={draft} loading={loading === "draft"}>Redraft</Button>
                <Button variant="primary" onClick={send} loading={loading === "send"} disabled={!mine.trim()}>
                  {loading === "send" ? "Sending & learning…" : `Send to ${firstName(from.name)}`}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-indigo-200 p-4">
            <Button variant="primary" onClick={draft} loading={loading === "draft"}>{loading === "draft" ? "Drafting…" : "Draft reply in my voice"}</Button>
            <span className="text-[13px] text-muted">Uses {styleRules.length} style rules learned from your past edits. Nothing is sent without you.</span>
          </div>
        )}
      </div>
    </Card>
  );
}
