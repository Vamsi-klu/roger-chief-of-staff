"use client";

import { useStore } from "@/lib/store";
import { Button } from "./ui";

export function Welcome() {
  const { update, logEvent } = useStore();
  const close = () => {
    update((s) => {
      s.welcomed = true;
    });
    logEvent("demo_started", "Started the demo", 0);
  };
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-stone-900/40 p-4 backdrop-blur-[2px]" role="dialog" aria-modal aria-labelledby="welcome-title">
      <div className="rise w-full max-w-lg rounded-2xl bg-panel p-7 shadow-2xl">
        <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-accent text-lg font-bold text-white">R</div>
        <h2 id="welcome-title" className="text-xl font-semibold tracking-tight">Meet Roger, your AI chief of staff</h2>
        <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
          One desk that tells you the most important thing to do next. Roger tracks what people owe you, briefs you before meetings and drafts your replies. Then it <b className="text-ink">learns from your corrections</b>, so it gets better every week.
        </p>
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-900">
          You are <b>Jordan Ellis, VP of Product at Lumora</b>, a fictional company. Every person, email and meeting is made-up test data. Your edits stay in this browser.
        </div>
        <ol className="mt-5 space-y-2 text-[14px]">
          <li><b>1.</b> Open the 10:00 <b>Q1 Roadmap Review</b> and generate its briefing.</li>
          <li><b>2.</b> Draft a nudge to Priya, who owes you a roadmap five days late.</li>
          <li><b>3.</b> Edit and send the AI draft to Hannah, then watch Roger learn your style.</li>
        </ol>
        <div className="mt-6 flex justify-end">
          <Button variant="primary" onClick={close}>
            Start the demo
          </Button>
        </div>
      </div>
    </div>
  );
}
