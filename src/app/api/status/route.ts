import { MODEL, claudeConfigured } from "@/server/claude";

export async function GET() {
  const live = claudeConfigured();
  return Response.json({ engine: live ? "claude" : "demo", model: live ? MODEL : null });
}
