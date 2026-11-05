// Everything you might want to change lives here.

/** Who the newsletter is for. The agent uses this to judge what matters and what to say to prospects. */
export const ABOUT_US = "Your business: what you sell, who you sell it to, and what you charge."

/** What to concentrate on, such as "AI news". Leave empty to cover everything. */
export const FOCUS = ""

/** The rivals the agent checks each week. Use each one's real name and website. */
export const COMPETITORS = [
  { name: "Anytown Kitchens", domain: "anytownkitchens.example" },
  { name: "Sample & Sons", domain: "sampleandsons.example" },
  { name: "Example Interiors", domain: "exampleinteriors.example" },
]

/** The only labels a story can carry. None of them accuses anybody of anything. */
export const KICKERS = ["PRICE WATCH", "NOW HIRING", "NEW ON THE SITE", "IN THE NEWS", "NEW LAUNCH", "BIG WIN", "FIRST LOOK"] as const

export const LIMITS = {
  maxSteps: 45, // Rounds of the agent choosing what to do next.
  maxCostUsd: 1.5, // The run wraps up once it has spent this on AI.
  maxMinutes: 12, // Cloudflare allows a scheduled run 15 minutes.
  maxStories: 6,
  pageChars: 6000, // How much of each page the agent reads.
  snapshotChars: 60000, // How much of each page is kept to compare with next week.
}
