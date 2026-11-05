import type { Env } from "./types"

/** Call a model on OpenRouter and return its reply as parsed JSON. Tries twice, because replies occasionally come back cut short. */
export async function askJson<T>(env: Env, o: { system: string; user: string; web?: boolean; maxTokens: number }): Promise<T> {
  let problem = ""
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": env.PUBLIC_URL,
        "X-Title": "Prospect Scout",
      },
      body: JSON.stringify({
        model: env.MODEL,
        temperature: 0.2,
        max_tokens: o.maxTokens,
        // Thinking uses up max_tokens and can leave an empty reply. These jobs do not need it.
        reasoning: { enabled: false },
        ...(o.web ? { plugins: [{ id: "web", max_results: 15 }] } : {}),
        messages: [{ role: "system", content: o.system }, { role: "user", content: o.user }],
      }),
      signal: AbortSignal.timeout(120000),
    })
    if (!res.ok) {
      problem = `OpenRouter ${res.status}: ${(await res.text()).slice(0, 200)}`
      continue
    }
    const data = (await res.json()) as { choices?: { finish_reason?: string; message?: { content?: string | null } }[]; error?: { message?: string } }
    const text = data.choices?.[0]?.message?.content ?? ""
    const start = text.indexOf("{")
    const end = text.lastIndexOf("}")
    try {
      if (start >= 0 && end > start) return JSON.parse(text.slice(start, end + 1)) as T
    } catch {
      // fall through to the retry
    }
    problem = `OpenRouter reply was not usable (${data.choices?.[0]?.finish_reason ?? data.error?.message ?? "no reply"})`
  }
  throw new Error(problem)
}
