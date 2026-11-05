import { writeIssue } from "./agent"
import { renderIssue } from "./tabloid"
import type { Env, LastIssue, Log } from "./types"

async function sendEmail(env: Env, subject: string, html: string): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.FROM_EMAIL, to: [env.NOTIFY_EMAIL], subject, html }),
  })
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`)
}

/** One issue, start to finish. A practice run saves no memory and sends no email. */
export async function runRag(env: Env, o: { log: Log; dry?: boolean }): Promise<void> {
  const { log, dry } = o
  try {
    const last = await env.RAG.get<LastIssue>("issue:last", "json")
    const number = (last?.number ?? 0) + 1
    log(`Starting issue ${number}${dry ? " (practice)" : ""}`)
    const { issue, desk } = await writeIssue(env, last, number, log)
    const { subject, html } = renderIssue(issue)

    const id = crypto.randomUUID()
    await env.RAG.put(`preview:${id}`, html, { expirationTtl: 60 * 60 * 24 * 14 })
    await env.RAG.put(`data:${id}`, JSON.stringify(issue), { expirationTtl: 60 * 60 * 24 * 14 })
    log(`\n${issue.stories.length} stories, ${issue.checks.steps} steps, about US$${issue.costUsd.toFixed(2)}`)
    for (const p of issue.problems) log(`Problem: ${p}`)
    log(`Preview: ${env.PUBLIC_URL}/preview/${id}`)

    if (dry) {
      log("Practice run, so nothing was emailed or remembered.")
      return
    }
    await sendEmail(env, subject, html)
    log(`Emailed to ${env.NOTIFY_EMAIL}`)
    // Remember this week only once the email has gone, so a failed send can be run again.
    for (const [key, text] of desk.snapshots) await env.RAG.put(key, text)
    const memory: LastIssue = { number, date: issue.date, headlines: issue.stories.map((s) => s.headline) }
    await env.RAG.put("issue:last", JSON.stringify(memory))
  } catch (e) {
    const reason = (e as Error).message
    log(`Failed: ${reason}`)
    if (!dry) await sendEmail(env, "The Rival Rag didn't make it to print", `<p>This week's issue failed: ${reason.replace(/[<>&]/g, "")}</p>`).catch(() => {})
  }
}
