import type { Env, Speed } from "./types"

type Audit = { score?: number | null; title?: string; displayValue?: string; numericValue?: number; metricSavings?: Record<string, number>; details?: { data?: string } }

/** Run Google PageSpeed Insights for phones. Returns null if the site could not be tested. */
export async function testSpeed(env: Env, url: string): Promise<Speed | null> {
  const q = new URLSearchParams({ url, strategy: "mobile", category: "performance", key: env.PAGESPEED_API_KEY })
  const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, { signal: AbortSignal.timeout(90000) })
  if (!res.ok) return null
  const data = (await res.json()) as { lighthouseResult?: { finalDisplayedUrl?: string; runtimeError?: unknown; categories?: { performance?: { score?: number | null } }; audits?: Record<string, Audit> } }
  const lh = data.lighthouseResult
  const score = lh?.categories?.performance?.score
  if (!lh?.audits || typeof score !== "number") return null
  const a = lh.audits
  const faults = Object.values(a)
    .filter((x) => typeof x.score === "number" && x.score < 0.9 && x.metricSavings)
    .map((x) => ({ x, ms: (x.metricSavings!.LCP ?? 0) + (x.metricSavings!.TBT ?? 0) }))
    .filter((f) => f.ms >= 200)
    .sort((p, q2) => q2.ms - p.ms)
    .slice(0, 3)
    .map((f) => `${f.x.title}${f.x.displayValue ? ` (${f.x.displayValue.replace(/ /g, " ")})` : ""}`)
  const value = (k: string) => (a[k]?.displayValue ?? "n/a").replace(/ /g, " ")
  return {
    score: Math.round(score * 100),
    lcp: value("largest-contentful-paint"),
    fcp: value("first-contentful-paint"),
    tbt: value("total-blocking-time"),
    cls: value("cumulative-layout-shift"),
    lcpMs: a["largest-contentful-paint"]?.numericValue ?? 0,
    faults,
    screenshot: a["final-screenshot"]?.details?.data ?? null,
    finalUrl: lh.finalDisplayedUrl ?? url,
  }
}
