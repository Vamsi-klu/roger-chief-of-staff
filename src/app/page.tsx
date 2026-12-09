"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Avatar, Badge, Button, Card, SectionLabel, cx } from "@/components/ui";
import { computeFocus, kindLabel, type FocusItem, type FocusKind } from "@/lib/desk";
import { usePerson, useStore } from "@/lib/store";
import { dayLabel, daysBetween, timeOfDay } from "@/lib/text";

const KIND_TONE: Record<FocusKind, "red" | "amber" | "indigo" | "violet" | "green" | "neutral"> = {
  deliver: "red",
  reply: "amber",
  prep: "indigo",
  grade: "violet",
  nudge: "amber",
  materials: "neutral",
  custom: "neutral",
};

export default function DeskPage() {
  const { state, update, logEvent, toast } = useStore();
  const person = usePerson();
  const [newTask, setNewTask] = useState("");
  const now = new Date();
  const focus = useMemo(() => computeFocus(state), [state]);
  const [top, ...rest] = focus;

  const todayMeetings = state.meetings
    .filter((m) => daysBetween(now, m.start) === 0)
    .sort((a, b) => a.start.localeCompare(b.start));
  const waitingOnYou = state.emails.filter((e) => e.status === "waiting" && e.important).length + state.asks.filter((a) => a.direction === "mine" && a.status === "open").length;
  const hour = now.getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const done = (item: FocusItem) => {
    update((s) => {
      if (item.kind === "custom") s.tasks = s.tasks.filter((t) => `custom:${t.id}` !== item.key);
      else s.desk[item.key] = { ...s.desk[item.key], done: true };
    });
    logEvent("desk_item_done", item.title, 0);
    toast("Done — next item is up");
  };
  const snooze = (item: FocusItem, hours: number) => {
    update((s) => {
      s.desk[item.key] = { snoozedUntil: new Date(Date.now() + hours * 3_600_000).toISOString() };
    });
    toast(hours >= 24 ? "Snoozed until tomorrow" : `Snoozed for ${hours}h`);
  };
  const addTask = () => {
    const title = newTask.trim();
    if (!title) return;
    update((s) => {
      s.tasks.push({ id: crypto.randomUUID(), title, priority: 60, createdAt: new Date().toISOString() });
    });
    setNewTask("");
    logEvent("task_added", title, 0);
  };

  return (
    <div className="rise">
      <div className="mb-6">
        <div className="text-[13px] text-muted">{now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</div>
        <h1 className="mt-0.5 text-[26px] font-semibold tracking-tight">
          {greet}, {state.me.name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-[14.5px] text-muted">
          {focus.length} things on your desk · {todayMeetings.length} meetings today · {waitingOnYou} people waiting on you
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-6">
          {top ? (
            <Card className="relative overflow-hidden p-6">
              <div className="absolute inset-y-0 left-0 w-1 bg-accent" />
              <div className="mb-3 flex items-center gap-2">
                <span className="text-[12px] font-semibold tracking-wide text-accent-ink uppercase">Do this now</span>
                <Badge tone={KIND_TONE[top.kind]}>{kindLabel(top.kind)}</Badge>
              </div>
              <div className="flex items-start gap-3">
                {top.personId && <Avatar person={person(top.personId)} size={36} />}
                <div className="min-w-0">
                  <h2 className="text-[19px] leading-snug font-semibold tracking-tight">{top.title}</h2>
                  <p className="mt-1 text-[14px] text-muted">{top.detail}</p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {top.kind === "custom" ? (
                  <Button variant="primary" onClick={() => done(top)}>Mark done</Button>
                ) : (
                  <Link href={top.href}>
                    <Button variant="primary">{top.action} →</Button>
                  </Link>
                )}
                {top.kind !== "custom" && <Button onClick={() => done(top)}>Done</Button>}
                <Button variant="ghost" onClick={() => snooze(top, 2)}>Snooze 2h</Button>
                <Button variant="ghost" onClick={() => snooze(top, 24)}>Tomorrow</Button>
              </div>
            </Card>
          ) : (
            <Card className="p-8 text-center">
              <div className="text-lg font-semibold">Desk is clear 🎉</div>
              <p className="mt-1 text-muted">Nothing urgent. Reset the demo to replay the scenario.</p>
            </Card>
          )}

          <div>
            <SectionLabel>Up next · {rest.length}</SectionLabel>
            <Card className="divide-y divide-line">
              {rest.map((item) => (
                <div key={item.key} className="group flex items-center gap-3 px-4 py-3">
                  {item.personId ? <Avatar person={person(item.personId)} size={26} /> : <span className="size-[26px] shrink-0 rounded-full bg-stone-100" />}
                  <Link href={item.href} className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge tone={KIND_TONE[item.kind]}>{kindLabel(item.kind)}</Badge>
                      <span className="truncate text-[14px] font-medium">{item.title}</span>
                    </div>
                    <div className="mt-0.5 truncate text-[12.5px] text-muted">{item.detail}</div>
                  </Link>
                  <div className="hidden shrink-0 gap-1 transition-opacity md:flex md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
                    <Button size="sm" variant="ghost" onClick={() => snooze(item, 24)} aria-label={`Snooze ${item.title}`}>Snooze</Button>
                    <Button size="sm" variant="ghost" onClick={() => done(item)} aria-label={`Mark ${item.title} done`}>Done</Button>
                  </div>
                </div>
              ))}
              <form
                className="flex gap-2 p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  addTask();
                }}
              >
                <input
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                  placeholder="Add something to your desk…"
                  aria-label="New to-do"
                  className="h-9 flex-1 rounded-lg border border-line bg-panel px-3 text-[14px] outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
                />
                <Button type="submit" disabled={!newTask.trim()}>Add</Button>
              </form>
            </Card>
          </div>
        </div>

        <div className="space-y-6">
          <WeekStrip />
          <div>
            <SectionLabel>Today</SectionLabel>
            <Card className="divide-y divide-line">
              {todayMeetings.map((m) => {
                const past = new Date(m.start) < now;
                return (
                  <Link key={m.id} href={`/briefings?focus=${m.id}`} className={cx("block px-4 py-3 hover:bg-stone-50", past && "opacity-60")}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] tabular-nums text-muted">{timeOfDay(m.start)}</span>
                      {m.briefing ? <Badge tone="green">Briefed</Badge> : m.preRead?.receivedAt ? <Badge tone="indigo">Pre-read in</Badge> : m.preRead ? <Badge>Awaiting pre-read</Badge> : null}
                    </div>
                    <div className="mt-0.5 text-[14px] font-medium">{m.title}</div>
                  </Link>
                );
              })}
            </Card>
          </div>
          <DemoTour />
        </div>
      </div>
    </div>
  );
}

function WeekStrip() {
  const { state } = useStore();
  const now = new Date();
  const days = [0, 1, 2, 3, 4].map((d) => {
    const date = new Date(now);
    date.setDate(date.getDate() + d);
    const ms = state.meetings.filter((m) => daysBetween(now, m.start) === d);
    const minutes = ms.reduce((a, m) => a + m.durationMin, 0);
    const withMaterials = ms.filter((m) => m.preRead);
    const received = withMaterials.filter((m) => m.preRead?.receivedAt).length;
    return { d, date, count: ms.length, minutes, received, expected: withMaterials.length };
  });
  return (
    <div>
      <SectionLabel>This week</SectionLabel>
      <Card className="p-4">
        <div className="grid grid-cols-5 gap-2">
          {days.map((day) => {
            const load = day.minutes >= 150 ? "Heavy" : day.minutes >= 60 ? "Medium" : "Light";
            return (
              <div key={day.d} className="text-center" title={`${day.count} meetings, ${day.minutes} min`}>
                <div className="text-[11px] text-muted">{day.d === 0 ? "Today" : dayLabel(day.date.toISOString()).split(",")[0]}</div>
                <div className="mx-auto mt-1.5 flex h-14 w-6 items-end overflow-hidden rounded-md bg-stone-100">
                  <div
                    className={cx("w-full rounded-md", load === "Heavy" ? "bg-rose-400" : load === "Medium" ? "bg-amber-400" : "bg-emerald-400")}
                    style={{ height: `${Math.max(8, Math.min(100, (day.minutes / 240) * 100))}%` }}
                  />
                </div>
                <div className="mt-1 text-[11px] font-medium">{load}</div>
                {day.expected > 0 && (
                  <div className={cx("text-[10.5px]", day.received < day.expected ? "text-amber-700" : "text-muted")}>
                    {day.received}/{day.expected} docs
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function DemoTour() {
  const { state } = useStore();
  const did = (t: string) => state.events.some((e) => e.type === t);
  const steps = [
    { t: "briefing_generated", label: "Generate a meeting briefing", href: "/briefings?focus=m1" },
    { t: "nudge_sent", label: "Send a nudge from Follow-ups", href: "/follow-ups?focus=a1" },
    { t: "email_sent", label: "Edit & send an AI draft", href: "/inbox?focus=e1" },
    { t: "briefing_graded", label: "Grade a briefing (close the loop)", href: "/briefings?focus=m0" },
    { t: "asks_captured", label: "Capture asks from meeting notes", href: "/follow-ups?capture=1" },
  ];
  const completed = steps.filter((s) => did(s.t)).length;
  return (
    <div>
      <SectionLabel>
        Demo tour · {completed}/{steps.length}
      </SectionLabel>
      <Card className="p-2">
        {steps.map((s) => (
          <Link key={s.t} href={s.href} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] hover:bg-stone-50">
            <span className={cx("flex size-5 items-center justify-center rounded-full text-[11px]", did(s.t) ? "bg-emerald-500 text-white" : "border border-stone-300")} aria-hidden>{did(s.t) ? "✓" : ""}</span>
            <span className={cx(did(s.t) && "text-muted line-through")}>{s.label}</span>
          </Link>
        ))}
      </Card>
    </div>
  );
}
