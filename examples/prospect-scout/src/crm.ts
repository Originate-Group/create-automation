import type { Env, Prospect } from "./types"

// Replace these two functions with calls to your own CRM's API. As written they expect a small
// service of your own at CRM_URL, which answers GET ?domains=a,b with {"known":["a"]}
// and POST with {"status":"created","url":"..."} or {"status":"skipped","reason":"..."}.
const headers = (env: Env) => ({ Authorization: `Bearer ${env.CRM_TOKEN}`, "Content-Type": "application/json" })

/** Which of these domains are already in your CRM. Leave CRM_URL empty to skip this. */
export async function alreadyKnown(env: Env, domains: string[]): Promise<Set<string>> {
  const known = new Set<string>()
  if (!env.CRM_URL) return known
  for (let i = 0; i < domains.length; i += 40) {
    const q = encodeURIComponent(domains.slice(i, i + 40).join(","))
    const res = await fetch(`${env.CRM_URL}?domains=${q}`, { headers: headers(env), signal: AbortSignal.timeout(30000) })
    if (!res.ok) throw new Error(`CRM check failed (${res.status})`)
    for (const d of ((await res.json()) as { known: string[] }).known) known.add(d)
  }
  return known
}

/** Add one prospect to your pipeline, with its contact and everything the job found. */
export async function addToPipeline(env: Env, p: Prospect): Promise<Prospect["crm"]> {
  if (!env.CRM_URL) return { status: "not sent", reason: "no CRM set up, email only" }
  const res = await fetch(env.CRM_URL, {
    method: "POST",
    headers: headers(env),
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      company: p.company.name || p.name,
      website: p.url,
      source: "Prospect Scout",
      phone: p.company.phone ?? null,
      briefing: p.research,
      speed: { score: p.speed.score, lcp: p.speed.lcp, tbt: p.speed.tbt, faults: p.speed.faults, reportUrl: p.reportUrl },
      screenshotUrl: p.screenshotUrl,
      facts: p.company,
      foundBy: p.search,
      contact: p.contact,
    }),
  })
  const body = (await res.json().catch(() => ({}))) as { status?: string; url?: string; reason?: string; error?: string }
  if (!res.ok || !body.status) return { status: "failed", reason: body.error ?? `HTTP ${res.status}` }
  return { status: body.status, reason: body.reason, url: body.url }
}
