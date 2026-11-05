export interface Env {
  STORE: KVNamespace
  NOTIFY_EMAIL: string
  FROM_EMAIL: string
  MODEL: string
  OPENROUTER_API_KEY: string
  RESEND_API_KEY: string
  RUN_TOKEN: string
}

export type Log = (line: string) => void

export interface RunOptions {
  log: Log
  /** Practice run: save nothing, send nothing, spend no credits. */
  dry?: boolean
  limit?: number
}

export interface Report {
  /** Goes in the email subject. */
  headline: string
  /** One line per result, as HTML. Escape anything that came from outside. */
  lines: string[]
  /** Anything that went wrong. Shown at the top of the email. */
  problems: string[]
}
