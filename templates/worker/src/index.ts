import { checkKeys } from "./check"
import { runJob } from "./job"
import { PAGE } from "./page"
import { sendSummary } from "./notify"
import type { Env, Log } from "./types"

const NAME = "My automation"
const noIndex = { "X-Robots-Tag": "noindex, nofollow" }

function sameToken(a: string, b: string): boolean {
  if (!a || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Runs the job and always reports, even if it fails. A dry run sends nothing. */
async function run(env: Env, log: Log, dry = false, limit?: number): Promise<void> {
  let report
  try {
    report = await runJob(env, { log, dry, limit })
  } catch (e) {
    report = { headline: "run failed", lines: [], problems: [(e as Error).message] }
    log(`Run stopped: ${(e as Error).message}`)
  }
  if (dry) return log(`Dry run finished, nothing saved or sent: ${report.headline}`)
  await sendSummary(env, NAME, report)
  log(`Summary sent: ${report.headline}`)
}

export default {
  // The scheduled run, from the cron trigger in wrangler.jsonc.
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(run(env, (line) => console.log(line)))
  },

  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)

    // The test page's buttons call these. Each one needs the password and streams its log back.
    if ((url.pathname === "/run" || url.pathname === "/check") && request.method === "POST") {
      const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "")
      if (!sameToken(token, env.RUN_TOKEN)) return new Response("Unauthorized", { status: 401, headers: noIndex })
      const limit = Number(url.searchParams.get("limit")) || undefined
      const { readable, writable } = new TransformStream()
      const writer = writable.getWriter()
      const encoder = new TextEncoder()
      const log: Log = (line) => { console.log(line); writer.write(encoder.encode(`${line}\n`)).catch(() => {}) }
      const job = url.pathname === "/check" ? checkKeys(env, log) : run(env, log, url.searchParams.get("dry") === "1", limit)
      ctx.waitUntil(job.catch((e) => log(`Failed: ${(e as Error).message}`)).finally(() => writer.close().catch(() => {})))
      return new Response(readable, { headers: { ...noIndex, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } })
    }

    return new Response(PAGE, { headers: { ...noIndex, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } })
  },
} satisfies ExportedHandler<Env>
