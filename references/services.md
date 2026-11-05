# Services and keys

Check the service's current docs before quoting a price or menu path, because these change. Always pick the least access that does the job.

## Cloudflare (runs the job)
- **Sign in:** you run `npx wrangler login`, and they click Allow in the browser. No key is needed.
- **Cost:** Workers Paid is from US$5 a month. The free plan allows only 10 ms of CPU per run, which is too short for most real jobs.

## OpenRouter (one API for all the AI models, and how a job brings in agentic AI)
- **Name:** `OPENROUTER_API_KEY`
- **Get it:** https://openrouter.ai/keys
- **Limit:** set a credit limit on the key. Once it's used up, requests are refused until you raise it.
- **Web search:** to let a model search the web, add `plugins: [{ id: "web", max_results: 15 }]` to a request. Our searches cost about 2 US cents with thinking off.
- **Agents:** to let a model choose its own steps, send a `tools` list and run each `tool_calls` entry it replies with, in a loop, until it says it's finished. See `examples/rival-rag/src/agent.ts`. Add `usage: { include: true }` to read each call's real cost, so the job can stop at a limit. Our first two full issues cost 72 US cents and US$1.03.

## Google PageSpeed Insights (website speed tests)
- **Name:** `PAGESPEED_API_KEY`
- **Get it:** https://console.cloud.google.com/apis/credentials, then enable the PageSpeed Insights API.
- **Limit:** restrict the key to that one API.

## Apollo (company and contact data)
- **Name:** `APOLLO_API_KEY`
- **Get it:** Settings, Integrations, API Keys, Create new key. API access depends on the Apollo plan.
- **Limit:** select only the endpoints the job needs and leave "Set as master key" off.
- **Credits:** `mixed_people/api_search` uses none and returns partly masked names, with no email or LinkedIn address. `organizations/enrich` and `people/match` use 1 credit per match.

## Resend (sending email)
- **Name:** `RESEND_API_KEY`
- **Get it:** https://resend.com/api-keys. Verify a sending domain first.
- **Limit:** sending access, restricted to one domain.

## Other services

For a CRM, spreadsheet or chat tool, look up its current API docs and find out:

1. What the key is called and where it's created
2. The narrowest permission that allows the job
3. A harmless request that proves the key works without changing anything, which you add to `src/check.ts` so **Check my keys** covers it
