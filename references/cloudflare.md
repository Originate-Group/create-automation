# Cloudflare setup

## Signing in

Run `npx wrangler login` yourself. A browser page opens and they click Allow, so no key is needed.

If their organisation needs something tighter, they can create a token at My Profile, API Tokens, with the permissions below.

### Suggested starting permissions

| Applies to | Permission | Level | Why |
|---|---|---|---|
| Account | Workers Scripts | Edit | Deploys the Worker and its cron trigger |
| Account | Workers KV Storage | Edit | Stores what the job has seen |
| Account | Workers Tail | Read | Live logs |
| Account | Account Settings | Read | Lets Wrangler find the account |
| User | User Details | Read | Lets Wrangler confirm who you are |
| User | Memberships | Read | Lets Wrangler list your accounts |

### Which zones to begin with

A zone is one domain on Cloudflare.

1. **No zone.** A Worker on its `workers.dev` address needs none, so start here.
2. **One spare domain.** Choose "Specific zone" and a domain nothing important depends on. Give it Zone Read and DNS Read, and add DNS Edit only when ready to practise.
3. **The main domain, later.** Email depends on its DNS records, so give DNS Edit an end date.

Avoid "All zones" and the Global API Key: neither is needed, and both reach far more than the job does.

## Limits

| | Free | Paid |
|---|---|---|
| Outside requests per run | 50 | 10,000 |
| CPU time per scheduled run | 10 ms | 30 seconds for jobs running more often than hourly, otherwise 15 minutes |
| Clock time per scheduled run | 15 minutes | 15 minutes |
| Cron triggers per account | 5 | 250 |

Waiting for an API to answer doesn't count as CPU time, so slow APIs are fine on Paid. These figures were checked in November 2026, so confirm them at https://developers.cloudflare.com/workers/platform/limits/.

## Cron

Five values: minute, hour, day of month, month, day of week. Times are UTC.

- `0 7 * * 1` is every Monday at 07:00 UTC
- `0 6 * * *` is every day at 06:00 UTC
- `0 8 1 * *` is 08:00 UTC on the first of each month

## Adding secrets

Workers & Pages, the Worker, **Settings**, **Variables and Secrets**, **Add**, type **Secret**, name and value, **Add variable** for more, then **Deploy**. Nobody can read a value back afterwards, so they should keep a copy in a password manager.

## Running on demand

The starter's home page has a password box and three buttons: **Check my keys**, **Practice run** and **One real run**. The log appears on the page. They should keep the page open until it finishes, because closing it can stop the run.

## Two Workers talking to each other

Two Workers on the same `workers.dev` subdomain can't reach each other over their public addresses (Cloudflare answers 404). Add a service binding to `wrangler.jsonc`:

```jsonc
"services": [{ "binding": "OTHER", "service": "other-worker-name" }]
```

Then call `env.OTHER.fetch(url, options)`.
