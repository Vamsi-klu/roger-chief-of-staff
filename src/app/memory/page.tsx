"use client";

import { useState } from "react";
import { Badge, Button, Card, PageHeader, SectionLabel, cx } from "@/components/ui";
import { useStore } from "@/lib/store";
import { relDays } from "@/lib/text";
import type { Loop } from "@/lib/types";

const LOOPS: { id: Loop; title: string; blurb: string }[] = [
  { id: "email", title: "Writing style", blurb: "Learned by comparing AI drafts with the emails you actually sent." },
  { id: "briefing", title: "What you care about in meetings", blurb: "Learned by grading each briefing against what the meeting covered." },
  { id: "roger", title: "How you follow up", blurb: "Applied to every follow-up nudge Roger writes." },
];

export default function MemoryPage() {
  const { state, update, logEvent } = useStore();
  const [loop, setLoop] = useState<Loop>("email");
  const [text, setText] = useState("");

  const add = () => {
    if (!text.trim()) return;
    update((s) => {
      s.memory.unshift({ id: crypto.randomUUID(), loop, text: text.trim(), learnedAt: new Date().toISOString(), source: "Added by you", active: true });
    });
    logEvent("memory_added", text.trim().slice(0, 60), 0);
    setText("");
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state.memory, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "roger-memory.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const learnedInSession = state.memory.filter((m) => m.learnedAt > state.seededAt && m.source !== "Added by you").length;

  return (
    <div className="rise">
      <PageHeader
        title="Memory"
        subtitle="One shared memory that every loop reads and writes. You can see, edit and switch off anything Roger learned, and swap the AI model without reteaching it."
        right={<Button onClick={exportJson}>Export JSON</Button>}
      />
      {learnedInSession > 0 && (
        <div className="rise mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13.5px] text-emerald-900">
          Roger learned <b>{learnedInSession}</b> new thing{learnedInSession > 1 ? "s" : ""} from your corrections in this session.
        </div>
      )}

      <div className="space-y-6">
        {LOOPS.map((l) => {
          const items = state.memory.filter((m) => m.loop === l.id);
          return (
            <section key={l.id}>
              <SectionLabel>
                {l.title} · {items.filter((i) => i.active).length} active
              </SectionLabel>
              <p className="-mt-1 mb-2 text-[12.5px] text-muted">{l.blurb}</p>
              <Card className="divide-y divide-line">
                {items.map((m) => (
                  <div key={m.id} className={cx("flex items-start gap-3 px-4 py-3", !m.active && "opacity-50")}>
                    <input
                      type="checkbox"
                      className="mt-1 size-4 accent-indigo-600"
                      checked={m.active}
                      aria-label={m.active ? "Switch off" : "Switch on"}
                      onChange={() =>
                        update((s) => {
                          const x = s.memory.find((y) => y.id === m.id)!;
                          x.active = !x.active;
                        })
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px]">{m.text}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                        <span>{m.source}</span>
                        <span>· {relDays(m.learnedAt)}</span>
                        {m.learnedAt > state.seededAt && m.source !== "Added by you" && <Badge tone="green">new</Badge>}
                      </div>
                    </div>
                    <Button size="sm" variant="danger" onClick={() => update((s) => void (s.memory = s.memory.filter((y) => y.id !== m.id)))} aria-label="Forget this">
                      Forget
                    </Button>
                  </div>
                ))}
                {items.length === 0 && <div className="px-4 py-3 text-[13.5px] text-muted">Nothing learned yet.</div>}
              </Card>
            </section>
          );
        })}

        <Card className="p-4">
          <div className="mb-2 text-[14px] font-medium">Teach Roger something directly</div>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <select
              value={loop}
              onChange={(e) => setLoop(e.target.value as Loop)}
              className="h-9 rounded-lg border border-line bg-white px-2 text-[14px]"
              aria-label="Which loop"
            >
              {LOOPS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder='e.g. "Never schedule anything before 9:30"'
              aria-label="New preference"
              className="h-9 min-w-60 flex-1 rounded-lg border border-line bg-white px-3 text-[14px] outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
            />
            <Button type="submit" variant="primary" disabled={!text.trim()}>Add</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
