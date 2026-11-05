import { COMPETITORS } from "./config"
import type { Issue, Story } from "./types"

const RED = "#d8101a"
const YELLOW = "#ffe100"
const INK = "#111111"
const SHOUT = "Impact,'Haettenschweiler','Arial Narrow Bold','Arial Black',Arial,sans-serif"
const PRINT = "Georgia,'Times New Roman',Times,serif"
const LABEL = "Arial,Helvetica,sans-serif"

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const safeUrl = (u: string) => (/^https?:\/\//.test(u) ? esc(u) : "#")
const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "")
  } catch {
    return "source"
  }
}

const kicker = (k: string) => `<span style="display:inline-block;background:${YELLOW};color:${INK};font:bold 12px/1 ${LABEL};letter-spacing:1px;padding:6px 8px;text-transform:uppercase">${esc(k)}</span>`

const source = (s: Story) => `<p style="margin:10px 0 0;font:12px/1.5 ${LABEL};color:#555">${esc(s.when)} &middot; <a href="${safeUrl(s.sourceUrl)}" style="color:${RED};font-weight:bold">Read it at ${esc(host(s.sourceUrl))}</a></p>`

const yourMove = (s: Story) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0 0"><tr><td style="background:#fff7bf;border-left:6px solid ${RED};padding:10px 12px;font:14px/1.45 ${LABEL};color:${INK}"><b style="color:${RED};text-transform:uppercase;letter-spacing:.5px">Your move:</b> ${esc(s.yourMove)}</td></tr></table>`

function splash(s: Story): string {
  return `<tr><td style="padding:20px 22px 22px">
${kicker(s.kicker)}
<h1 class="splash" style="margin:12px 0 14px;font:400 58px/1.02 ${SHOUT};color:${INK};text-transform:uppercase;letter-spacing:.2px">${esc(s.headline)}</h1>
${s.image ? `<img src="${safeUrl(s.image)}" alt="From ${esc(s.competitor)}'s website" width="596" style="display:block;width:100%;max-width:596px;height:auto;max-height:320px;object-fit:cover;border:3px solid ${INK};margin:0 0 14px">` : ""}
<p style="margin:0;font:bold 18px/1.45 ${PRINT};color:${INK}">${esc(s.story)}</p>
${source(s)}${yourMove(s)}
</td></tr>`
}

function story(s: Story): string {
  return `<tr><td style="padding:0 22px"><div style="border-top:5px solid ${INK}"></div></td></tr>
<tr><td style="padding:16px 22px 20px">
${kicker(s.kicker)}
<h2 class="head" style="margin:10px 0 10px;font:400 34px/1.05 ${SHOUT};color:${INK};text-transform:uppercase">${esc(s.headline)}</h2>
<p style="margin:0;font:16px/1.5 ${PRINT};color:${INK}">${esc(s.story)}</p>
${source(s)}${yourMove(s)}
</td></tr>`
}

function nothingHappened(): string {
  return `<tr><td style="padding:20px 22px 22px">${kicker("IN THE NEWS")}
<h1 class="splash" style="margin:12px 0 14px;font:400 58px/1.02 ${SHOUT};color:${INK};text-transform:uppercase">Silence on all fronts</h1>
<p style="margin:0;font:bold 18px/1.45 ${PRINT};color:${INK}">Your rivals kept their heads down this week. Our reporter checked, found nothing worth printing and refused to make anything up.</p></td></tr>`
}

function weather(issue: Issue): string {
  const count = (name: string) => issue.stories.filter((s) => s.competitor === name).length
  const row = (name: string) => {
    const n = count(name)
    const [word, bg, fg] = n >= 2 ? ["STORMY", RED, "#fff"] : n === 1 ? ["CHANGEABLE", YELLOW, INK] : ["DEAD CALM", "#e8e8e8", INK]
    const note = issue.quiet.find((q) => q.competitor === name)?.note
    return `<tr><td style="padding:8px 10px 8px 0;border-bottom:1px solid #ccc;font:bold 14px/1.35 ${LABEL};color:${INK};vertical-align:top" width="150">${esc(name)}</td><td style="padding:8px 10px 8px 0;border-bottom:1px solid #ccc;vertical-align:top" width="96"><span style="display:inline-block;background:${bg};color:${fg};font:bold 11px/1 ${LABEL};letter-spacing:.5px;padding:5px 6px">${word}</span></td><td style="padding:8px 0;border-bottom:1px solid #ccc;font:13px/1.4 ${LABEL};color:#333;vertical-align:top">${note ? esc(note) : `${n} ${n === 1 ? "story" : "stories"} in this issue`}</td></tr>`
  }
  const rule = issue.salesDesk.length ? "" : `<tr><td style="padding:0 22px"><div style="border-top:5px solid ${INK}"></div></td></tr>`
  return `${rule}
<tr><td style="padding:16px 22px 22px"><h2 class="head" style="margin:0 0 8px;font:400 30px/1.05 ${SHOUT};color:${RED};text-transform:uppercase">Rival weather</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${COMPETITORS.map((c) => row(c.name)).join("")}</table></td></tr>`
}

function salesDesk(lines: string[]): string {
  if (!lines.length) return ""
  return `<tr><td style="background:${INK};padding:20px 22px 24px">
<h2 class="head" style="margin:0 0 10px;font:400 34px/1.05 ${SHOUT};color:${YELLOW};text-transform:uppercase">The sales desk</h2>
<p style="margin:0 0 12px;font:13px/1.4 ${LABEL};color:#ddd">What to say on your calls this week</p>
${lines.map((l, i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 10px"><tr><td width="34" valign="top" style="font:400 26px/1 ${SHOUT};color:${YELLOW}">${i + 1}</td><td style="font:15px/1.45 ${PRINT};color:#fff">${esc(l)}</td></tr></table>`).join("")}
</td></tr>`
}

const cents = (usd: number) => (usd < 1 ? `${Math.max(1, Math.round(usd * 100))} US cents` : `US$${usd.toFixed(2)}`)

export function renderIssue(issue: Issue): { subject: string; html: string } {
  const [lead, ...rest] = issue.stories
  const c = issue.checks
  const read = c.pages + c.changes
  const inside = [`${COMPETITORS.length} ${COMPETITORS.length === 1 ? "rival" : "rivals"} checked`, `${read} ${read === 1 ? "page" : "pages"} read`, `${c.searches} ${c.searches === 1 ? "search" : "searches"}`, `${issue.stories.length} ${issue.stories.length === 1 ? "story" : "stories"}`].join(" &middot; ")
  const subject = lead ? `THE RIVAL RAG: ${lead.headline}` : "THE RIVAL RAG: Silence on all fronts"
  const problems = issue.problems.length
    ? `<p style="margin:0 0 10px;font:bold 12px/1.5 ${LABEL};color:${RED}">Corrections and problems: ${issue.problems.map(esc).join(" ")}</p>`
    : ""
  const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(subject)}</title>
<style>a{text-decoration:underline}@media (max-width:520px){.mast{font-size:62px!important}.splash{font-size:42px!important}.head{font-size:28px!important}.tag{display:none!important}}</style></head>
<body style="margin:0;background:#d9d6cf;padding:18px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;background:#fbfaf6">

<tr><td style="background:${INK};padding:7px 14px;color:#fff;font:bold 11px/1.3 ${LABEL};letter-spacing:.5px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="color:#fff;font:bold 11px/1.3 ${LABEL}">No. ${issue.number} &middot; ${esc(issue.date)}</td><td align="right" style="color:${YELLOW};font:bold 11px/1.3 ${LABEL}">Cost to make: ${esc(cents(issue.costUsd))}</td></tr></table></td></tr>

<tr><td style="background:${RED};padding:14px 18px 12px;text-align:center">
<div class="mast" style="font:400 94px/.95 ${SHOUT};color:#fff;text-transform:uppercase;letter-spacing:1px">The Rival Rag</div>
<div style="margin-top:6px;font:italic bold 15px/1.3 ${PRINT};color:#fff">All the goss on the competition, every Monday</div>
</td></tr>

<tr><td style="background:${YELLOW};padding:7px 14px;text-align:center;font:bold 12px/1.4 ${LABEL};color:${INK}">${inside}</td></tr>

${lead ? splash(lead) : nothingHappened()}
${rest.map(story).join("")}
${salesDesk(issue.salesDesk)}
${weather(issue)}

<tr><td style="background:#efece4;padding:14px 22px 18px;border-top:2px solid ${INK}">
${problems}
<p style="margin:0;font:12px/1.5 ${LABEL};color:#444">${issue.firstIssue ? "This is the first issue, so there's no earlier copy of any page to compare with. Page changes show from No. 2. " : ""}Written by an AI agent that only reads public pages. Every story links to its source, so check it before you quote it. The headlines are for fun and this paper is for your eyes only.</p>
</td></tr>

</table></td></tr></table></body></html>`
  return { subject, html }
}
