import { ITEMS, MAX_ITEMS } from "./config"
import type { Env, Report, RunOptions } from "./types"
import { escapeHtml } from "./notify"

/**
 * Your job goes here. Keep these habits:
 * - Handle each item on its own, so one failure gets noted and the job moves on.
 * - Check opts.dry before saving, sending or spending credits.
 * - Put a timeout on every outside call.
 * This example checks whether some web addresses are up.
 */
export async function runJob(env: Env, opts: RunOptions): Promise<Report> {
  const report: Report = { headline: "", lines: [], problems: [] }
  const items = ITEMS.slice(0, Math.min(opts.limit ?? MAX_ITEMS, MAX_ITEMS))

  for (const url of items) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) })
      opts.log(`${url}: ${res.status}`)
      report.lines.push(`${escapeHtml(url)}: ${res.status}`)
      if (!opts.dry) await env.STORE.put(`last:${url}`, String(res.status))
    } catch (e) {
      const message = `${url}: ${(e as Error).message}`
      opts.log(message)
      report.problems.push(message)
    }
  }

  report.headline = `${report.lines.length} checked, ${report.problems.length} problems`
  return report
}
