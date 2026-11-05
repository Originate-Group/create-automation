import type { Env, Log } from "./types"

type Test = [name: string, secret: keyof Env, good: number[], run: (key: string) => Promise<Response>]

// Each test is harmless: it proves the key works, uses no credits and sends nothing. Values are never shown.
// Add a line here for every key your job uses.
const TESTS: Test[] = [
  ["OpenRouter", "OPENROUTER_API_KEY", [200], (k) => fetch("https://openrouter.ai/api/v1/key", { headers: { Authorization: `Bearer ${k}` } })],
  // An empty email is refused with 422, which proves the key works and sends nothing.
  ["Resend", "RESEND_API_KEY", [422, 200], (k) => fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${k}`, "Content-Type": "application/json" }, body: "{}" })],
]

export async function checkKeys(env: Env, log: Log): Promise<void> {
  let bad = 0
  for (const [name, secret, good, run] of TESTS) {
    const key = env[secret]
    if (typeof key !== "string" || !key) {
      bad++
      log(`${name}: no key added yet`)
      continue
    }
    const status = await run(key).then((r) => r.status).catch(() => 0)
    if (good.includes(status)) log(`${name}: working`)
    else {
      bad++
      log(status === 401 || status === 403 ? `${name}: refused. Make a new key and add it again` : `${name}: not working (${status})`)
    }
  }
  log(bad ? `\n${bad} to fix.` : "\nAll working.")
}
