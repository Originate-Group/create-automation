import type { Company, Contact, Env, Person } from "./types"

const FREE_MAIL = /@(gmail|googlemail|outlook|hotmail|live|yahoo|ymail|icloud|me|aol|btinternet|sky)\./i

export class ApolloKeyError extends Error {}

async function apollo<T>(env: Env, path: string, body?: unknown): Promise<T | null> {
  const res = await fetch(`https://api.apollo.io/api/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: { "X-Api-Key": env.APOLLO_API_KEY, "Content-Type": "application/json", "Cache-Control": "no-cache" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30000),
  })
  if (res.status === 401 || res.status === 403) throw new ApolloKeyError(`Apollo refused the key (${res.status})`)
  if (!res.ok) return null
  return (await res.json()) as T
}

/** Company facts. Uses 1 Apollo credit. */
export async function companyFacts(env: Env, domain: string): Promise<Company> {
  const d = await apollo<{ organization?: Record<string, any> }>(env, `organizations/enrich?domain=${encodeURIComponent(domain)}`)
  const o = d?.organization
  if (!o) return {}
  return {
    name: o.name, headcount: o.estimated_num_employees ?? undefined, industry: o.industry ?? undefined,
    town: o.city ?? undefined, founded: o.founded_year ?? undefined, revenue: o.annual_revenue_printed ?? undefined,
    phone: o.primary_phone?.number ?? o.phone ?? undefined, linkedinUrl: o.linkedin_url ?? undefined,
    description: o.short_description ?? undefined,
  }
}

/** Senior people at the company. Free: names are partly masked until matched. */
export async function seniorPeople(env: Env, domain: string): Promise<Person[]> {
  const d = await apollo<{ people?: { id: string; first_name?: string; title?: string }[] }>(env, "mixed_people/api_search", {
    q_organization_domains_list: [domain],
    person_seniorities: ["owner", "founder", "c_suite", "partner", "director", "head"],
    per_page: 6,
  })
  return (d?.people ?? []).map((p) => ({ id: p.id, firstName: p.first_name ?? "", title: p.title ?? "" }))
}

/** Full name, LinkedIn and work email for one chosen person. Uses 1 Apollo credit. */
export async function revealPerson(env: Env, id: string): Promise<Contact | null> {
  const d = await apollo<{ person?: Record<string, any> }>(env, "people/match", { id, reveal_personal_emails: false, reveal_phone_number: false })
  const p = d?.person
  if (!p) return null
  const email = typeof p.email === "string" && p.email_status === "verified" && !FREE_MAIL.test(p.email) ? p.email : null
  return { firstName: p.first_name ?? "", lastName: p.last_name ?? "", title: p.title ?? "", linkedinUrl: p.linkedin_url ?? null, email, apolloId: p.id ?? id, found: true }
}
