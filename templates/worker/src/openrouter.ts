import type { Env } from "./types"

/**
 * Asks a model for JSON. Tries twice, because replies occasionally come back cut short.
 * Set web to true to let the model search the web. Tell the model to use only the facts you give it.
 */
export async function askJson<T>(env: Env, o: { system: string; user: string; web?: boolean; maxTokens: number }): Promise<T> {
  let problem = ""
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.OPENROUTER_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: env.MODEL,
        temperature: 0.2,
        max_tokens: o.maxTokens,
        // Thinking uses up max_tokens and can leave an empty reply. Simple jobs don't need it.
        reasoning: { enabled: false },
        ...(o.web ? { plugins: [{ id: "web", max_results: 15 }] } : {}),
        messages: [{ role: "system", content: o.system }, { role: "user", content: o.user }],
      }),
      signal: AbortSignal.timeout(120000),
    })
    if (!res.ok) {
      problem = `OpenRouter answered ${res.status}`
      continue
    }
    const data = (await res.json()) as { choices?: { finish_reason?: string; message?: { content?: string | null } }[] }
    const text = data.choices?.[0]?.message?.content ?? ""
    const start = text.indexOf("{")
    const end = text.lastIndexOf("}")
    try {
      if (start >= 0 && end > start) return JSON.parse(text.slice(start, end + 1)) as T
    } catch {
      // fall through to the retry
    }
    problem = `OpenRouter reply was not usable (${data.choices?.[0]?.finish_reason ?? "no reply"})`
  }
  throw new Error(problem)
}
