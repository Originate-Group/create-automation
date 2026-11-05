export interface Env {
  RAG: KVNamespace
  NOTIFY_EMAIL: string
  FROM_EMAIL: string
  PUBLIC_URL: string
  MODEL: string
  SEARCH_MODEL: string
  OPENROUTER_API_KEY: string
  APOLLO_API_KEY: string
  RESEND_API_KEY: string
  RUN_TOKEN: string
}

export type Log = (line: string) => void

export interface Page {
  url: string
  title: string
  text: string
  image?: string
  published?: string
}

export interface Story {
  competitor: string
  kicker: string
  headline: string
  story: string
  yourMove: string
  when: string
  sourceUrl: string
  sourceTitle: string
  image?: string
}

export interface Issue {
  number: number
  date: string
  firstIssue: boolean
  stories: Story[]
  salesDesk: string[]
  quiet: { competitor: string; note: string }[]
  checks: { searches: number; pages: number; changes: number; apollo: number; steps: number }
  costUsd: number
  problems: string[]
}

/** What the next issue needs to remember from this one. */
export interface LastIssue {
  number: number
  date: string
  headlines: string[]
}
