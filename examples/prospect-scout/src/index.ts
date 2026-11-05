import { checkKeys } from "./check"
import { PAGE } from "./page"
import { runScout } from "./scout"
import type { Env } from "./types"

function sameToken(a: string, b: string): boolean {
  if (!a || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

const noIndex = { "X-Robots-Tag": "noindex, nofollow" }

export default {
  // The weekly run, from the cron trigger in wrangler.jsonc.
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runScout(env, { log: (line) => console.log(line) }))
  },

  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)

    // Evidence images for the email and your CRM.
    const shot = url.pathname.match(/^\/shot\/([a-z0-9.-]+)\.jpg$/)
    if (shot && request.method === "GET") {
      const bytes = await env.SCOUT.get(`shot:${shot[1]}`, "arrayBuffer")
      if (!bytes) return new Response("Not found", { status: 404, headers: noIndex })
      return new Response(bytes, { headers: { ...noIndex, "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" } })
    }

    // The test page's buttons call these. Each one needs the password and streams its log back.
    if ((url.pathname === "/run" || url.pathname === "/check") && request.method === "POST") {
      const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "")
      if (!sameToken(token, env.RUN_TOKEN)) return new Response("Unauthorized", { status: 401, headers: noIndex })
      const number = (name: string) => { const n = Number(url.searchParams.get(name)); return n > 0 ? n : undefined }
      const { readable, writable } = new TransformStream()
      const writer = writable.getWriter()
      const encoder = new TextEncoder()
      const log = (line: string) => { console.log(line); writer.write(encoder.encode(`${line}\n`)).catch(() => {}) }
      const job = url.pathname === "/check"
        ? checkKeys(env, log)
        : runScout(env, { log, dry: url.searchParams.get("dry") === "1", limit: number("limit"), maxTests: number("tests") })
      ctx.waitUntil(job.catch((e) => log(`Failed: ${(e as Error).message}`)).finally(() => writer.close().catch(() => {})))
      return new Response(readable, { headers: { ...noIndex, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } })
    }

    return new Response(PAGE, { headers: { ...noIndex, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } })
  },
} satisfies ExportedHandler<Env>
