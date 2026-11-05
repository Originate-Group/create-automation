import { addToPipeline, alreadyKnown } from "./crm"
import { ApolloKeyError, companyFacts, revealPerson, seniorPeople } from "./apollo"
import { MAX_HEADCOUNT, MAX_PROSPECTS, MAX_SEARCHES, MIN_CANDIDATES, PSI_CONCURRENCY, SEEN_DAYS, SLOW_LCP_MS, SLOW_SCORE } from "./config"
import { buildEmail, sendEmail, type RunSummary } from "./email"
import { findBusinesses, searchFor } from "./find"
import { testSpeed } from "./pagespeed"
import { readHomePage, writeBriefing } from "./research"
import type { Candidate, Company, Contact, Env, Log, Person, Prospect, Speed } from "./types"

export interface RunOptions { log: Log; dry?: boolean; limit?: number; maxTests?: number }

const isSlow = (speed: Speed) => speed.score < SLOW_SCORE || speed.lcpMs >= SLOW_LCP_MS
const markSeen = (env: Env, domain: string, speed: Speed) => env.SCOUT.put(`seen:${domain}`, String(speed.score), { expirationTtl: SEEN_DAYS * 86400 })

async function inBatches<T>(items: T[], size: number, work: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(work))
}

/** The whole job, start to finish. Always ends with an email, even when a step fails. */
export async function runScout(env: Env, opts: RunOptions): Promise<RunSummary> {
  const { log, dry = false } = opts
  const limit = Math.min(opts.limit ?? MAX_PROSPECTS, MAX_PROSPECTS)
  const s: RunSummary = { searches: [], found: 0, tested: 0, slow: 0, added: 0, apolloCalls: 0, errors: [] }
  const prospects: Prospect[] = []
  let apolloOk = true

  try {
    // 1. Find businesses, skipping any we have tested or already hold.
    log("1. Finding businesses")
    const fresh = new Map<string, Candidate>()
    const now = new Date()
    for (let i = 0; i < MAX_SEARCHES && fresh.size < MIN_CANDIDATES; i++) {
      const { sector, town } = searchFor(now, i)
      s.searches.push(`${sector} in ${town}`)
      // One bad search should not stop the run: note it and try the next one.
      const hits = await findBusinesses(env, sector, town).catch((e) => {
        s.errors.push(`Search "${sector} in ${town}": ${(e as Error).message}`)
        log(`   ${sector} in ${town}: search failed, trying the next one`)
        return [] as Candidate[]
      })
      const known = await alreadyKnown(env, hits.map((h) => h.domain))
      let added = 0
      for (const h of hits) {
        if (fresh.has(h.domain) || known.has(h.domain) || (await env.SCOUT.get(`seen:${h.domain}`))) continue
        fresh.set(h.domain, h)
        added++
      }
      log(`   ${sector} in ${town}: ${hits.length} found, ${added} new`)
    }
    s.found = fresh.size

    // 2. Test each one on Google PageSpeed.
    const candidates = [...fresh.values()].slice(0, opts.maxTests ?? fresh.size)
    log(`2. Testing ${candidates.length} sites on PageSpeed`)
    const tested: { c: Candidate; speed: Speed }[] = []
    await inBatches(candidates, PSI_CONCURRENCY, async (c) => {
      const speed = await testSpeed(env, c.url).catch(() => null)
      if (!speed) return log(`   ${c.domain}: could not be tested`)
      s.tested++
      tested.push({ c, speed })
      log(`   ${c.domain}: ${speed.score}/100, largest paint ${speed.lcp}`)
      // Fast sites are done with. Slow ones are only marked once researched, so any
      // left over by the weekly cap are still there for next week's run.
      if (!dry && !isSlow(speed)) await markSeen(env, c.domain, speed)
    })

    // 3. Keep the slow ones, worst first.
    const slow = tested.filter((t) => isSlow(t.speed)).sort((a, b) => b.speed.lcpMs - a.speed.lcpMs)
    s.slow = slow.length
    log(`3. ${slow.length} of ${tested.length} count as slow (score under ${SLOW_SCORE}, or largest paint ${SLOW_LCP_MS / 1000} seconds or more)`)

    // 4. Research each slow site until we have enough.
    for (const { c, speed } of slow) {
      if (prospects.length >= limit) break
      log(`4. Researching ${c.name}`)
      if (!dry) await markSeen(env, c.domain, speed)
      let company: Company = {}
      let people: Person[] = []
      let contact: Contact | null = null
      if (apolloOk && !dry) {
        try {
          company = await companyFacts(env, c.domain)
          s.apolloCalls++
          people = await seniorPeople(env, c.domain)
        } catch (e) {
          if (!(e instanceof ApolloKeyError)) throw e
          apolloOk = false
          s.errors.push(`${e.message}. Prospects below have no company facts or named contact until the key is replaced.`)
          log(`   ${e.message}`)
        }
      }
      if (company.headcount && company.headcount > MAX_HEADCOUNT) {
        log(`   skipped: ${company.headcount} staff is over the ${MAX_HEADCOUNT} limit`)
        continue
      }
      const home = await readHomePage(c.url)
      const research = await writeBriefing(env, c, speed, company, people, home)
      if (research.bestContact >= 0 && apolloOk && !dry) {
        try {
          contact = await revealPerson(env, people[research.bestContact].id)
          s.apolloCalls++
        } catch (e) {
          s.errors.push(`${c.domain}: ${(e as Error).message}`)
        }
      }
      let screenshotUrl: string | null = null
      if (speed.screenshot && !dry) {
        const bytes = Uint8Array.from(atob(speed.screenshot.split(",")[1] ?? ""), (ch) => ch.charCodeAt(0))
        await env.SCOUT.put(`shot:${c.domain}`, bytes, { expirationTtl: 180 * 86400 })
        screenshotUrl = `${env.PUBLIC_URL}/shot/${c.domain}.jpg`
      }
      const p: Prospect = {
        ...c, speed, company, contact, research, screenshotUrl, apolloChecked: apolloOk && !dry,
        linkedinSearch: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${company.name || c.name} owner director`)}`,
        reportUrl: `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(c.url)}&form_factor=mobile`,
        crm: { status: "dry run" },
      }
      // 5. Add to the pipeline.
      if (!dry) {
        p.crm = await addToPipeline(env, p).catch((e) => ({ status: "failed", reason: (e as Error).message }))
        if (p.crm.status === "created") s.added++
        if (p.crm.status === "failed") s.errors.push(`${c.domain}: not added to the CRM, ${p.crm.reason}`)
        log(`   CRM: ${p.crm.status}${p.crm.reason ? `, ${p.crm.reason}` : ""}`)
        if (p.crm.status === "skipped") continue
      } else {
        log(`   would add, contact: ${research.bestContact >= 0 ? people[research.bestContact]?.title : "none picked"}`)
      }
      prospects.push(p)
    }
  } catch (e) {
    s.errors.push((e as Error).message)
    log(`Run stopped: ${(e as Error).message}`)
  }

  // 6. Email the week's list, even if something went wrong.
  const { subject, html } = buildEmail(prospects, s)
  if (dry) {
    log(`5. Dry run, nothing saved and no email sent. Subject would be: ${subject}`)
    return s
  }
  await sendEmail(env, subject, html)
  await env.SCOUT.put("run:latest", JSON.stringify({ at: new Date().toISOString(), ...s }))
  log(`5. Email sent: ${subject}`)
  return s
}
