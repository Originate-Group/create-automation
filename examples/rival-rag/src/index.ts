import { checkKeys } from "./check"
import { PAGE } from "./page"
import { runRag } from "./rag"
import type { Env } from "./types"

function sameToken(a: string, b: string): boolean {
  if (!a || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

const noIndex = { "X-Robots-Tag": "noindex, nofollow" }

export default {
  // The weekly issue, from the cron trigger in wrangler.jsonc.
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runRag(env, { log: (line) => console.log(line) }))
  },

  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)

    // A finished issue, at a long random address that isn't listed anywhere.
    const preview = url.pathname.match(/^\/preview\/([0-9a-f-]{36})$/)
    if (preview && request.method === "GET") {
      const html = await env.RAG.get(`preview:${preview[1]}`)
      if (!html) return new Response("Not found", { status: 404, headers: noIndex })
      return new Response(html, { headers: { ...noIndex, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } })
    }

    // The test page's buttons call these. Each one needs the password and streams its log back.
    if ((url.pathname === "/run" || url.pathname === "/check") && request.method === "POST") {
      const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "")
      if (!sameToken(token, env.RUN_TOKEN)) return new Response("Unauthorized", { status: 401, headers: noIndex })
      const { readable, writable } = new TransformStream()
      const writer = writable.getWriter()
      const encoder = new TextEncoder()
      const log = (line: string) => { console.log(line); writer.write(encoder.encode(`${line}\n`)).catch(() => {}) }
      const job = url.pathname === "/check" ? checkKeys(env, log) : runRag(env, { log, dry: url.searchParams.get("dry") === "1" })
      ctx.waitUntil(job.catch((e) => log(`Failed: ${(e as Error).message}`)).finally(() => writer.close().catch(() => {})))
      return new Response(readable, { headers: { ...noIndex, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } })
    }

    return new Response(PAGE, { headers: { ...noIndex, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } })
  },
} satisfies ExportedHandler<Env>
