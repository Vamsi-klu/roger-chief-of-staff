"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, type ReactNode } from "react";
import { computeFocus } from "@/lib/desk";
import { useStore } from "@/lib/store";
import { daysBetween } from "@/lib/text";
import { Avatar, Button, cx } from "./ui";
import { ThemeToggle } from "./ThemeToggle";
import { Welcome } from "./Welcome";

const NAV = [
  { href: "/", label: "Desk", hint: "What to do now" },
  { href: "/follow-ups", label: "Follow-ups", hint: "Who owes what" },
  { href: "/briefings", label: "Briefings", hint: "Meeting prep loop" },
  { href: "/inbox", label: "Inbox", hint: "Draft-and-learn loop" },
  { href: "/memory", label: "Memory", hint: "What Roger learned" },
  { href: "/impact", label: "Impact", hint: "Time saved & traction" },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state, ready, engine, reset, toastMsg } = useStore();

  const counts = useMemo(() => {
    const now = new Date();
    return {
      "/": computeFocus(state, now).length,
      "/follow-ups": state.asks.filter((a) => a.status === "open" && daysBetween(a.dueAt, now) > 0).length,
      "/briefings": state.meetings.filter((m) => daysBetween(now, m.start) === 0 && new Date(m.start) > now).length,
      "/inbox": state.emails.filter((e) => e.status === "waiting").length,
    } as Record<string, number>;
  }, [state]);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-line bg-side md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-b-0">
        <div className="flex items-center gap-2.5 px-5 pt-5 pb-3">
          <div className="flex size-8 items-center justify-center rounded-lg bg-accent text-[15px] font-bold text-white">R</div>
          <div>
            <div className="text-[15px] font-semibold leading-tight">Roger</div>
            <div className="text-[11.5px] text-muted leading-tight">AI chief of staff</div>
          </div>
          <ThemeToggle className="ml-auto" />
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible md:pb-0" aria-label="Main">
          {NAV.map((n) => {
            const active = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
            const c = ready ? counts[n.href] : 0;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cx(
                  "group flex shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-[14px] transition-colors",
                  active ? "bg-panel font-medium text-ink shadow-sm ring-1 ring-line" : "text-stone-600 hover:bg-panel/70",
                )}
              >
                <span>
                  {n.label}
                  <span className="hidden text-[11.5px] font-normal text-muted md:block">{n.hint}</span>
                </span>
                {c > 0 && <span className="rounded-full bg-stone-200/80 px-1.5 text-[11px] font-medium tabular-nums text-stone-700">{c}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto hidden space-y-3 p-4 md:block">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[12px] leading-snug text-amber-900">
            <b>Demo data only.</b> {state.company}, its people, emails and meetings are fictional test data. Nothing here is real, and your edits stay in this browser.
          </div>
          <div className="flex items-center justify-between text-[12px] text-muted">
            <span className="flex items-center gap-1.5" title={engine.model ?? "Rule-based demo engine (no API key configured)"}>
              <span className={cx("size-2 rounded-full", engine.engine === "claude" ? "bg-emerald-500" : "bg-amber-500")} />
              {engine.engine === "claude" ? "Claude live" : "Demo engine"}
            </span>
            <Button size="sm" variant="ghost" onClick={() => confirm("Reset all demo data to a fresh copy?") && reset()}>
              Reset demo
            </Button>
          </div>
          <div className="flex items-center gap-2 border-t border-line pt-3">
            <Avatar person={state.me} size={30} />
            <div className="min-w-0">
              <div className="truncate text-[13px] font-medium">{state.me.name}</div>
              <div className="truncate text-[11.5px] text-muted">{state.me.role}</div>
            </div>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-5xl px-5 py-7 md:px-10 md:py-10">{ready ? children : <Loading />}</div>
      </main>

      {ready && !state.welcomed && <Welcome />}

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
        {toastMsg && <div className="rise pointer-events-auto rounded-xl bg-stone-900 px-4 py-2.5 text-[13.5px] text-white shadow-lg ring-1 ring-white/10">{toastMsg}</div>}
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div className="space-y-4" aria-busy>
      <div className="h-8 w-48 animate-pulse rounded-lg bg-stone-200/70" />
      <div className="h-40 animate-pulse rounded-2xl bg-stone-200/50" />
      <div className="h-24 animate-pulse rounded-2xl bg-stone-200/40" />
    </div>
  );
}
