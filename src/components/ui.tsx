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
    primary: "bg-accent text-white hover:bg-indigo-700 shadow-sm",
    secondary: "bg-white text-ink border border-line hover:bg-stone-50",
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

export function Avatar({ person, size = 28 }: { person: Pick<Person, "name" | "color">; size?: number }) {
  const initials = person.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: person.color, fontSize: size * 0.38 }}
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
          <line x1={pad.l} x2={w - pad.r} y1={y(v)} y2={y(v)} stroke="#ece9e3" />
          <text x={pad.l - 6} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="#8a867f">
            {format(v)}
          </text>
        </g>
      ))}
      <path d={area} fill="#4f46e5" opacity="0.07" />
      <path d={path} fill="none" stroke="#4f46e5" strokeWidth="2" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r={p.live ? 5 : 3.2} fill={p.live ? "#10b981" : "#4f46e5"} stroke="white" strokeWidth="1.5">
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
        "w-full rounded-xl border border-line bg-white p-3 text-[14px] leading-relaxed outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100",
        props.className,
      )}
    />
  );
}
