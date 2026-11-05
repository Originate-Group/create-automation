import { askJson } from "./openrouter"
import type { Candidate, Company, Env, Person, Research, Speed } from "./types"

/** Read the home page's title, description and any legal name, as background for the write-up. */
export async function readHomePage(url: string): Promise<{ title: string; description: string; legal: string }> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": "ProspectScout/1.0" }, signal: AbortSignal.timeout(15000), redirect: "follow" })
    const html = (await res.text()).slice(0, 400000)
    const pick = (re: RegExp) => (html.match(re)?.[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 300)
    const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, " ")
    return {
      title: pick(/<title[^>]*>([\s\S]*?)<\/title>/i),
      description: pick(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i),
      legal: text.match(/[A-Z][A-Za-z&' -]{2,50}\s(?:Ltd|Limited|LLP|PLC)\b/)?.[0]?.trim() ?? "",
    }
  } catch {
    return { title: "", description: "", legal: "" }
  }
}

const tidy = (s: unknown) => String(s ?? "").replace(/\s*[—–]\s*/g, ", ").trim()

/** Turn the facts into a short briefing and pick who to connect with. Only ever uses the facts it is given. */
export async function writeBriefing(env: Env, c: Candidate, speed: Speed, company: Company, people: Person[], home: { title: string; description: string; legal: string }): Promise<Research> {
  const r = await askJson<Record<string, unknown>>(env, {
    system: `You brief the owner of a UK web agency on a sales prospect. Use only the facts given: never invent clients, awards, numbers or names, and never mention how the business was found. Plain British English. No em dashes, no hype, no "X, not Y" constructions. Reply with JSON only.`,
    user: `Business: ${c.name} (${c.domain}), found by the search "${c.search}".
Home page title: ${home.title}
Home page description: ${home.description}
Legal name seen on site: ${home.legal || "none"}
Apollo company data: ${JSON.stringify({ ...company, phone: undefined, linkedinUrl: undefined })}
Google PageSpeed on mobile: score ${speed.score}/100, largest contentful paint ${speed.lcp}, first contentful paint ${speed.fcp}, total blocking time ${speed.tbt}, layout shift ${speed.cls}.
Biggest faults: ${speed.faults.join("; ") || "none listed"}
People at the company (index, first name, job title):
${people.map((p, i) => `${i}. ${p.firstName}, ${p.title}`).join("\n") || "none found"}

Return JSON:
{"summary":"one or two sentences on what the business does, written about them in the third person",
"whySlow":"one sentence, about them in the third person, on what this speed means for their customers on a phone, using their real numbers",
"bestContact":index of the person most likely to decide on a new website (owner, managing partner, managing director, then marketing), or -1 if nobody fits,
"contactReason":"under 15 words on why this person",
"firstMessage":"a LinkedIn message to send AFTER they accept a blank connection request. Under 60 words, addressed by first name (or "Hi there" if no person was picked), warm and specific. Mention their real mobile score once and offer to share the report. Say 'your website'. No sales pitch and no link."}`,
    maxTokens: 900,
  })
  const best = Number(r.bestContact)
  return {
    summary: tidy(r.summary), whySlow: tidy(r.whySlow), contactReason: tidy(r.contactReason), firstMessage: tidy(r.firstMessage),
    bestContact: Number.isInteger(best) && best >= 0 && best < people.length ? best : -1,
  }
}
