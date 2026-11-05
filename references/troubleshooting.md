# Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| A service answers 401 or 403 | The key is wrong, has stopped working or lacks a permission | Make a new key, replace it on Cloudflare's secrets page, then click **Check my keys** |
| OpenRouter replies are empty or cut short | Model thinking used up `max_tokens` | Set `reasoning: { enabled: false }` and raise `max_tokens`. Retry once |
| OpenRouter says "Reasoning is mandatory" | That model has to think, so it can't take `reasoning: { enabled: false }` | Use `reasoning: { effort: "low" }`, raise `max_tokens`, and send each reply's `reasoning_details` back with its message |
| An agent stops after a step or two | Nothing makes it keep going | Refuse its finish call until it has done the minimum, and say in the brief what a proper look involves |
| A site looks blocked by its robots file | The check treats a wildcard such as `/*?x=` as the whole site | Match `*` as a wildcard and let the longest matching rule win |
| Model reply isn't valid JSON | The model added words around it | Take the text from the first `{` to the last `}`, and retry once |
| One failure stops the whole run | No error handling around that step | Catch errors per item, add them to the report and carry on |
| 404 calling another Worker | Both Workers are on the same `workers.dev` subdomain | Use a service binding, see `cloudflare.md` |
| Run stops with a CPU error | The account is on the free plan | Move to Workers Paid |
| Old behaviour straight after a deploy | The new version is still spreading | Wait 30 seconds and try again |
| The log stops partway | The test page was closed or lost connection | Keep the page open, or check the Worker's Logs on Cloudflare |
| Nothing arrives on schedule | Cron runs in UTC, or the summary email failed | Check the time in UTC, and the Worker's Logs in the Cloudflare dashboard |
| Emails don't arrive | The sending domain isn't verified | Verify it in Resend and check the `from` address uses that domain |
