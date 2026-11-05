import { BLOCKED_DOMAINS, BLOCKED_SUFFIXES, SECTORS, TOWNS } from "./config"
import { askJson } from "./openrouter"
import type { Candidate, Env } from "./types"

/** The search for this week, moving through sectors and towns so results stay fresh. */
export function searchFor(now: Date, offset: number): { sector: string; town: string } {
  const week = Math.floor(now.getTime() / (7 * 86400000)) + offset
  return { sector: SECTORS[week % SECTORS.length], town: TOWNS[week % TOWNS.length] }
}

export function domainOf(raw: string): string | null {
  try {
    const host = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).hostname.toLowerCase().replace(/^www\./, "")
    return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ? host : null
  } catch {
    return null
  }
}

function blocked(domain: string): boolean {
  return BLOCKED_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`)) || BLOCKED_SUFFIXES.some((s) => domain.endsWith(s))
}

/** Ask a model with live web search for real local firms. Every result is then proven by PageSpeed loading it. */
export async function findBusinesses(env: Env, sector: string, town: string): Promise<Candidate[]> {
  const search = `${sector} in ${town}`
  const reply = await askJson<{ businesses?: { name?: string; website?: string; town?: string }[] }>(env, {
    system: "You find real UK small businesses from web search results. Your whole reply is one JSON object starting with {. Return the object even if you find only a few businesses, and use an empty list if you find none.",
    user: `Find 12 independent ${search}, UK, with their own websites. Exclude directories, national chains, franchises, review sites and comparison sites. Return {"businesses":[{"name":"","website":"https://...","town":""}]} using only businesses and URLs that appear in the search results.`,
    web: true,
    maxTokens: 2500,
  })
  const out: Candidate[] = []
  for (const b of reply.businesses ?? []) {
    const domain = b.website ? domainOf(b.website) : null
    if (!domain || !b.name || blocked(domain)) continue
    out.push({ name: b.name.trim(), url: new URL(/^https?:/i.test(b.website!) ? b.website! : `https://${b.website}`).origin, domain, town: b.town?.trim() || town, search })
  }
  return out
}
