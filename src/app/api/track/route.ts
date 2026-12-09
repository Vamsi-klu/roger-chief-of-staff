import { z } from "zod";

// Anonymous usage events. They go to the function logs as one JSON line each
// (searchable in Vercel's runtime logs), so we can measure real traction
// without storing personal data. Only event names and numbers are accepted.
const Event = z.object({
  type: z.string().regex(/^[a-z_]{2,40}$/),
  minutesSaved: z.number().min(0).max(240).default(0),
  rating: z.number().int().min(1).max(5).optional(),
  engine: z.enum(["claude", "demo"]).optional(),
  session: z.string().regex(/^[a-z0-9]{6,32}$/).optional(),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = Event.safeParse(body);
  if (!parsed.success) return new Response(null, { status: 400 });
  console.log(JSON.stringify({ kind: "roger_event", ...parsed.data, at: new Date().toISOString() }));
  return new Response(null, { status: 204 });
}
