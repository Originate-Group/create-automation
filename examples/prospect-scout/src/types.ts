export interface Env {
  SCOUT: KVNamespace
  NOTIFY_EMAIL: string
  FROM_EMAIL: string
  CRM_URL: string
  PUBLIC_URL: string
  MODEL: string
  OPENROUTER_API_KEY: string
  PAGESPEED_API_KEY: string
  APOLLO_API_KEY: string
  RESEND_API_KEY: string
  CRM_TOKEN: string
  RUN_TOKEN: string
}

export interface Candidate { name: string; url: string; domain: string; town: string; search: string }

export interface Speed {
  score: number; lcp: string; fcp: string; tbt: string; cls: string; lcpMs: number
  faults: string[]; screenshot: string | null; finalUrl: string
}

export interface Person { id: string; firstName: string; title: string }

export interface Contact {
  firstName: string; lastName: string; title: string; linkedinUrl: string | null; email: string | null
  apolloId: string | null; found: boolean
}

export interface Company {
  name?: string; headcount?: number; industry?: string; town?: string; founded?: number; revenue?: string
  phone?: string; linkedinUrl?: string; description?: string
}

export interface Research { summary: string; whySlow: string; bestContact: number; contactReason: string; firstMessage: string }

export interface Prospect extends Candidate {
  speed: Speed; company: Company; contact: Contact | null; apolloChecked: boolean; linkedinSearch: string; research: Research
  screenshotUrl: string | null; reportUrl: string; crm: { status: string; url?: string; reason?: string }
}

export type Log = (line: string) => void
