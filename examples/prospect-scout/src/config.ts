// Everything you would want to change lives here.

/** Who to look for. Each week the job moves on to the next sector and town. */
export const SECTORS = [
  "accountants", "solicitors", "architects", "independent dental practices", "vets",
  "estate agents", "physiotherapy clinics", "commercial builders", "HVAC and heating engineers",
  "independent financial advisers", "recruitment agencies", "commercial printers",
]
export const TOWNS = ["Bristol", "Bath", "Weston-super-Mare", "Exeter", "Cardiff", "Gloucester", "Taunton", "Swindon"]

/** A site counts as slow when its Google mobile score (0-100) is below this... */
export const SLOW_SCORE = 50
/** ...or its largest element takes this long to appear on a phone. Google calls anything over 4 seconds poor. */
export const SLOW_LCP_MS = 6000
/** Stop searching once this many new sites are lined up for testing. */
export const MIN_CANDIDATES = 20
/** Most web searches in one run. Each costs about 4 US cents on OpenRouter. */
export const MAX_SEARCHES = 4
/** Most prospects added in one run. Each uses up to 2 Apollo credits. */
export const MAX_PROSPECTS = 8
/** Skip firms bigger than this: they will not be buying from a small agency. */
export const MAX_HEADCOUNT = 250
/** PageSpeed tests running at the same time. */
export const PSI_CONCURRENCY = 4
/** Do not test a site again for this long. */
export const SEEN_DAYS = 120

/** Never treat these as businesses, even if a search returns them. */
export const BLOCKED_DOMAINS = [
  "yell.com", "checkatrade.com", "trustpilot.com", "facebook.com", "linkedin.com", "instagram.com", "x.com",
  "twitter.com", "youtube.com", "yelp.co.uk", "yelp.com", "google.com", "bing.com", "wikipedia.org",
  "thomsonlocal.com", "192.com", "scoot.co.uk", "cylex-uk.co.uk", "freeindex.co.uk", "bark.com", "unbiased.co.uk",
  "ratedpeople.com", "mybuilder.com", "trustatrader.com", "solicitors.lawsociety.org.uk", "reviewsolicitors.co.uk",
  "findaphysio.co.uk", "rightmove.co.uk", "zoopla.co.uk", "indeed.co.uk", "reed.co.uk", "companieshouse.gov.uk",
]
export const BLOCKED_SUFFIXES = [".gov.uk", ".nhs.uk", ".ac.uk", ".sch.uk", ".police.uk"]
