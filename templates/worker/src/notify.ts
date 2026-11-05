import type { Env, Report } from "./types"

export const escapeHtml = (s: unknown) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)

/** Sends the summary. Called even when the job fails, because a silent failure looks the same as a job that's working. */
export async function sendSummary(env: Env, name: string, report: Report): Promise<void> {
  const problems = report.problems.length
    ? `<div style="border:1px solid #fda29b;background:#fef3f2;border-radius:8px;padding:12px;margin-bottom:16px"><b>Problems in this run</b><br>${report.problems.map(escapeHtml).join("<br>")}</div>`
    : ""
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.FROM_EMAIL,
      to: [env.NOTIFY_EMAIL],
      subject: `${name}: ${report.headline}`,
      html: `<div style="font:14px/1.5 Arial,sans-serif;color:#101828">${problems}${report.lines.join("<br>") || "Nothing to report."}</div>`,
    }),
    signal: AbortSignal.timeout(30000),
  })
  if (!res.ok) throw new Error(`Resend answered ${res.status}`)
}
