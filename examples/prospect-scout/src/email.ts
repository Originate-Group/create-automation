import type { Env, Prospect } from "./types"

export interface RunSummary { searches: string[]; found: number; tested: number; slow: number; added: number; apolloCalls: number; errors: string[] }

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const link = (href: string, text: string) => `<a href="${esc(href)}" style="color:#1a56db">${esc(text)}</a>`
const scoreColour = (n: number) => (n < 30 ? "#b42318" : "#b54708")

function card(p: Prospect): string {
  const facts = [p.company.industry, p.company.town ?? p.town, p.company.headcount ? `${p.company.headcount} staff` : "", p.company.founded ? `founded ${p.company.founded}` : ""].filter(Boolean).join(" · ")
  const who = p.contact?.found
    ? `<b>${esc(p.contact.firstName)} ${esc(p.contact.lastName)}</b>, ${esc(p.contact.title)}<br>${p.contact.linkedinUrl ? link(p.contact.linkedinUrl, "Open their LinkedIn profile") : link(p.linkedinSearch, "Search LinkedIn for them")}${p.research.contactReason ? `<br><span style="color:#667085">${esc(p.research.contactReason)}</span>` : ""}`
    : `${p.apolloChecked ? "Apollo has nobody senior listed." : "Apollo was not checked."} ${link(p.linkedinSearch, "Search LinkedIn")}`
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e4e7ec;border-radius:10px;margin:0 0 16px"><tr>
${p.screenshotUrl ? `<td width="116" valign="top" style="padding:14px 0 14px 14px"><img src="${esc(p.screenshotUrl)}" width="102" alt="Phone view of ${esc(p.name)}" style="display:block;border:1px solid #e4e7ec;border-radius:6px"></td>` : ""}
<td valign="top" style="padding:14px;font:14px/1.5 -apple-system,Segoe UI,Arial,sans-serif;color:#101828">
<div style="font-size:16px;font-weight:700">${esc(p.company.name || p.name)}</div>
<div>${link(p.url, p.domain)}${facts ? ` · ${esc(facts)}` : ""}</div>
<div style="margin:8px 0;color:${scoreColour(p.speed.score)};font-weight:700">Mobile score ${p.speed.score}/100 · largest paint ${esc(p.speed.lcp)} · blocking ${esc(p.speed.tbt)}</div>
${p.speed.faults.length ? `<div style="color:#475467">${p.speed.faults.map(esc).join("<br>")}</div>` : ""}
<p style="margin:10px 0">${esc(p.research.summary)} ${esc(p.research.whySlow)}</p>
<div style="margin:10px 0"><span style="color:#667085;font-size:12px">Connect with, no note</span><br>${who}</div>
${p.research.firstMessage ? `<div style="margin:10px 0;padding:10px;background:#f9fafb;border-radius:6px"><span style="color:#667085;font-size:12px">First message, after they accept</span><br>${esc(p.research.firstMessage)}</div>` : ""}
<div style="font-size:13px">${p.crm.url ? link(p.crm.url, "Open in your CRM") : esc(p.crm.status === "failed" ? `Not added to the CRM: ${p.crm.reason}` : p.crm.reason ?? p.crm.status)} · ${link(p.reportUrl, "PageSpeed report")}</div>
</td></tr></table>`
}

export function buildEmail(prospects: Prospect[], s: RunSummary): { subject: string; html: string } {
  const week = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
  const subject = s.errors.length && !prospects.length
    ? `Prospect Scout: run failed, ${week}`
    : `Prospect Scout: ${prospects.length} slow ${prospects.length === 1 ? "site" : "sites"}, ${week}`
  const errors = s.errors.length
    ? `<div style="border:1px solid #fda29b;background:#fef3f2;border-radius:10px;padding:12px 14px;margin:0 0 16px"><b>Problems in this run</b><br>${s.errors.map(esc).join("<br>")}</div>`
    : ""
  const html = `<!doctype html><html><body style="margin:0;background:#f2f4f7;padding:20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;background:#fff;border-radius:12px"><tr><td style="padding:22px;font:14px/1.5 -apple-system,Segoe UI,Arial,sans-serif;color:#101828">
<div style="font-size:20px;font-weight:700;margin-bottom:4px">Prospect Scout</div>
<div style="color:#475467;margin-bottom:16px">Searched: ${s.searches.map(esc).join(", ") || "nothing"}. Found ${s.found} new businesses, tested ${s.tested}, ${s.slow} were slow, added ${s.added}. Apollo calls that use credits: ${s.apolloCalls}.</div>
${errors}${prospects.map(card).join("") || "<p>No new slow sites this week.</p>"}
</td></tr></table></td></tr></table></body></html>`
  return { subject, html }
}

export async function sendEmail(env: Env, subject: string, html: string): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.FROM_EMAIL, to: [env.NOTIFY_EMAIL], subject, html }),
  })
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`)
}
