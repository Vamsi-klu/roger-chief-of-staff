"use client";

import { track } from "@vercel/analytics";
import { useState } from "react";
import { THEME_KEY, type Theme } from "@/lib/theme";
import { cx } from "./ui";

function currentTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

/** A small sun/moon switch. Only rendered after mount (the app is client-seeded), so reading the DOM is safe. */
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>(currentTheme);
  const dark = theme === "dark";

  const toggle = () => {
    const next: Theme = dark ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* private mode: the choice just won't persist */
    }
    setTheme(next);
    try {
      track("theme_changed", { theme: next });
    } catch {
      /* analytics is optional */
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark theme"
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggle}
      className={cx(
        "relative inline-flex h-7 w-[52px] shrink-0 cursor-pointer items-center rounded-full border border-line bg-subtle transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        className,
      )}
    >
      {/* Track icons: sun on the left, moon on the right. */}
      <SunIcon className="absolute left-[7px] size-3.5 text-amber-500" />
      <MoonIcon className="absolute right-[7px] size-3.5 text-accent-ink" />
      {/* Knob covers the icon of the inactive side. */}
      <span
        aria-hidden
        className={cx(
          "absolute top-[3px] left-[3px] flex size-5 items-center justify-center rounded-full bg-panel shadow-sm ring-1 ring-line transition-transform duration-200 ease-out motion-reduce:transition-none",
          dark ? "translate-x-6" : "translate-x-0",
        )}
      >
        {dark ? <MoonIcon className="size-3 text-accent-ink" /> : <SunIcon className="size-3 text-amber-500" />}
      </span>
    </button>
  );
}

function SunIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
      <circle cx="8" cy="8" r="3" fill="currentColor" stroke="none" />
      <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />
    </svg>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden>
      <path d="M13.5 10.2A6 6 0 0 1 5.8 2.5a.5.5 0 0 0-.65-.6A6.5 6.5 0 1 0 14.1 10.85a.5.5 0 0 0-.6-.65z" />
    </svg>
  );
}
