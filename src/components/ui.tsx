"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { Engine, Person } from "@/lib/types";

export function cx(...xs: (string | false | null | undefined)[]) {
  return xs.filter(Boolean).join(" ");
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(0,0,0,0.04)]", className)}>{children}</div>;
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
export function Button({
  variant = "secondary",
  size = "md",
  loading,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md"; loading?: boolean }) {
  const styles: Record<Variant, string> = {
    primary: "bg-accent text-white hover:bg-accent-strong shadow-sm",
    secondary: "bg-panel text-ink border border-line hover:bg-stone-50",
    ghost: "text-muted hover:text-ink hover:bg-stone-100",
    danger: "text-rose-700 hover:bg-rose-50",
  };
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent cursor-pointer",
        size === "sm" ? "h-8 px-2.5 text-[13px]" : "h-9 px-3.5 text-sm",
        styles[variant],
        className,
      )}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Spinner() {
  return <span className="inline-block size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />;
}

type Tone = "neutral" | "red" | "amber" | "green" | "indigo" | "violet";
export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  const tones: Record<Tone, string> = {
    neutral: "bg-stone-100 text-stone-700",
    red: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
    amber: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
    green: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    indigo: "bg-accent-soft text-indigo-700 ring-1 ring-indigo-200",
    violet: "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  };
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap", tones[tone], className)}>{children}</span>;
}

/** White or near-black initials, whichever contrasts more with the avatar color (WCAG). */
function initialsColor(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#ffffff";
  const n = parseInt(m[1], 16);
  const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  const DARK_L = 0.0115; // luminance of #1b1a2e
  const onWhite = 1.05 / (L + 0.05);
  const onDark = (L + 0.05) / (DARK_L + 0.05);
  return onWhite >= onDark ? "#ffffff" : "#1b1a2e";
}

export function Avatar({ person, size = 28 }: { person: Pick<Person, "name" | "color">; size?: number }) {
  const initials = person.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{ width: size, height: size, background: person.color, color: initialsColor(person.color), fontSize: size * 0.38 }}
      title={person.name}
      aria-hidden
    >
      {initials}
    </span>
  );
}

export function EngineTag({ engine, note }: { engine: Engine; note?: string }) {
  return (
    <span title={note} className="inline-flex items-center gap-1 text-[11.5px] text-muted">
      <span className={cx("size-1.5 rounded-full", engine === "claude" ? "bg-emerald-500" : "bg-amber-500")} />
      {engine === "claude" ? "Claude" : "Demo engine"}
    </span>
  );
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[26px] font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-[14.5px] text-muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 text-[12px] font-semibold tracking-wide text-muted uppercase">{children}</h2>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <Card className="p-4">
      <div className="text-[12.5px] text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{value}</div>
      {hint && <div className="mt-1 text-[12px] text-muted">{hint}</div>}
    </Card>
  );
}

/** Small line chart of a learning curve. */
export function TrendChart({
  points,
  min,
  max,
  format = (v: number) => String(v),
  height = 120,
}: {
  points: { label: string; value: number; live?: boolean }[];
  min: number;
  max: number;
  format?: (v: number) => string;
  height?: number;
}) {
  const w = 520;
  const h = height;
  const pad = { l: 38, r: 12, t: 12, b: 18 };
  if (points.length === 0) return null;
  const x = (i: number) => pad.l + (points.length === 1 ? 0 : (i * (w - pad.l - pad.r)) / (points.length - 1));
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (h - pad.t - pad.b);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const area = `${path} L${x(points.length - 1)},${h - pad.b} L${x(0)},${h - pad.b} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Learning curve">
      {[min, (min + max) / 2, max].map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={w - pad.r} y1={y(v)} y2={y(v)} className="stroke-line" />
          <text x={pad.l - 6} y={y(v) + 3.5} textAnchor="end" fontSize="10" className="fill-muted">
            {format(v)}
          </text>
        </g>
      ))}
      <path d={area} className="fill-accent" opacity="0.1" />
      <path d={path} fill="none" className="stroke-accent" strokeWidth="2" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r={p.live ? 5 : 3.2} className={cx("stroke-panel", p.live ? "fill-emerald-500" : "fill-accent")} strokeWidth="1.5">
            <title>{`${p.label}: ${format(p.value)}${p.live ? " (you, live)" : ""}`}</title>
          </circle>
        </g>
      ))}
    </svg>
  );
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 20 20" className={cx("size-4", i <= value ? "fill-amber-400" : "fill-stone-200")} aria-hidden>
          <path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3.1-5.4 3.1 1.2-6L1.3 7.8l6.1-.7z" />
        </svg>
      ))}
    </span>
  );
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cx(
        "w-full rounded-xl border border-line bg-panel p-3 text-[14px] leading-relaxed outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100",
        props.className,
      )}
    />
  );
}
