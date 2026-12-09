import type { NextRequest } from "next/server";
import type { AiEnvelope } from "@/lib/ai-contract";
import { MODEL, claudeConfigured, describeError } from "@/server/claude";
import { allow } from "@/server/rate-limit";
import { TASKS, type TaskName } from "@/server/tasks";

export const maxDuration = 60;

export async function POST(req: NextRequest, ctx: RouteContext<"/api/ai/[task]">) {
  const { task } = await ctx.params;
  if (!(task in TASKS)) return Response.json({ error: `Unknown task "${task}"` }, { status: 404 });
  const spec = TASKS[task as TaskName];

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400 });
  }
  const parsed = spec.input.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid input", issues: parsed.error.issues.slice(0, 5) }, { status: 400 });
  }
  const input = parsed.data;
  const started = Date.now();

  // Demo engine: no key configured, or this visitor has used up their Claude budget.
  const runDemo = (note?: string): AiEnvelope<unknown> => ({
    engine: "demo",
    note,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: (spec.demo as (x: any) => unknown)(input),
  });

  let envelope: AiEnvelope<unknown>;
  if (!claudeConfigured()) {
    envelope = runDemo();
  } else if (!allow(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local")) {
    envelope = runDemo("Claude budget for this visitor reached; using the demo engine.");
  } else {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await (spec.claude as (x: any) => Promise<unknown>)(input);
      envelope = { engine: "claude", model: MODEL, data };
    } catch (err) {
      envelope = runDemo(`${describeError(err)} — answered by the demo engine instead.`);
    }
  }

  console.log(JSON.stringify({ kind: "ai_task", task, engine: envelope.engine, ms: Date.now() - started, fallback: Boolean(envelope.note) }));
  return Response.json(envelope);
}
