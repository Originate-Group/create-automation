# Prospect Scout

A worked example. Every Monday it finds local businesses, tests their websites on Google PageSpeed, keeps the slow ones, adds company facts and a senior contact from Apollo, writes a short briefing, adds each to your CRM and emails you the list. It never contacts anyone.

Change who it looks for in `src/config.ts`, and replace `src/crm.ts` with calls to your own CRM. Leave `CRM_URL` empty to use the email on its own.

Costs: about 2 US cents per search on OpenRouter, up to 2 Apollo credits per prospect, and the Workers Paid plan. Read `../../references/rules.md` before you contact anyone from the list.
