import type { AiEnvelope, AiTask } from "./ai-contract";

export async function callAi<T>(task: AiTask, payload: unknown): Promise<AiEnvelope<T>> {
  const res = await fetch(`/api/ai/${task}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? `Request failed (${res.status})`);
  }
  return res.json();
}
