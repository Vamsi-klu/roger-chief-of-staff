"use client";

import { track } from "@vercel/analytics";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { buildSeed, STATE_VERSION } from "./seed";
import type { AppState, Engine } from "./types";

// All state lives in the visitor's own browser (localStorage), seeded with
// fictional test data. Nothing personal is stored on a server.

const KEY = `roger:state:v${STATE_VERSION}`;
const SESSION_KEY = "roger:session";

interface EngineStatus {
  engine: Engine;
  model: string | null;
}

interface StoreCtx {
  state: AppState;
  ready: boolean;
  engine: EngineStatus;
  update: (fn: (draft: AppState) => void) => void;
  reset: () => void;
  logEvent: (type: string, label: string, minutesSaved?: number, extra?: { engine?: Engine; rating?: number }) => void;
  toast: (msg: string) => void;
  toastMsg: string | null;
}

const Ctx = createContext<StoreCtx | null>(null);

function sessionId() {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = Math.random().toString(36).slice(2, 12);
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  // null until mounted: the demo is seeded relative to "now" in the browser, never at build time.
  const [state, setState] = useState<AppState | null>(null);
  const [engine, setEngine] = useState<EngineStatus>({ engine: "demo", model: null });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let initial: AppState | null = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as AppState;
        if (saved.version === STATE_VERSION) initial = saved;
      }
    } catch {
      /* corrupted state: fall back to a fresh seed */
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
    setState(initial ?? buildSeed(new Date()));
    fetch("/api/status")
      .then((r) => r.json())
      .then((s: EngineStatus) => setEngine(s))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (state) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const update = useCallback((fn: (draft: AppState) => void) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const logEvent = useCallback<StoreCtx["logEvent"]>(
    (type, label, minutesSaved = 0, extra) => {
      update((s) => {
        s.events.unshift({ id: crypto.randomUUID(), type, label, at: new Date().toISOString(), minutesSaved });
        s.events = s.events.slice(0, 300);
      });
      // Traction: Vercel Web Analytics custom event + an anonymous server log line.
      try {
        track(type, { minutesSaved, ...(extra?.engine ? { engine: extra.engine } : {}) });
      } catch {
        /* analytics is optional */
      }
      const payload = JSON.stringify({ type, minutesSaved, session: sessionId(), ...extra });
      if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
      else fetch("/api/track", { method: "POST", body: payload, headers: { "content-type": "application/json" } }).catch(() => {});
    },
    [update],
  );

  const reset = useCallback(() => {
    const fresh = buildSeed(new Date());
    fresh.welcomed = true;
    setState(fresh);
    toast("Demo data reset to a fresh copy of the fictional test data");
  }, [toast]);

  const value = useMemo(
    () => (state ? { state, ready: true, engine, update, reset, logEvent, toast, toastMsg } : null),
    [state, engine, update, reset, logEvent, toast, toastMsg],
  );
  if (!state) return <BootScreen />;
  return <Ctx.Provider value={value as StoreCtx}>{children}</Ctx.Provider>;
}

function BootScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center" aria-busy>
      <div className="flex items-center gap-3 text-[14px] text-muted">
        <div className="flex size-8 animate-pulse items-center justify-center rounded-lg bg-accent text-[15px] font-bold text-white">R</div>
        Setting up your desk…
      </div>
    </div>
  );
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export function usePerson() {
  const { state } = useStore();
  return useCallback(
    (id: string) => (id === "me" ? state.me : state.people.find((p) => p.id === id)) ?? { id, name: id, role: "", color: "#94a3b8", email: "" },
    [state.me, state.people],
  );
}

export function useLessons() {
  const { state } = useStore();
  return useCallback(
    (loop: "email" | "briefing" | "roger") => state.memory.filter((m) => m.active && m.loop === loop).map((m) => m.text),
    [state.memory],
  );
}
