# create-automation

A Claude Code skill that walks you through building a scheduled automation on Cloudflare Workers, step by step and in plain English. It's written for people who haven't done this before, and you won't need to type any commands.

| Stage | What happens |
|---|---|
| 1. Plan | Claude asks one question at a time and writes a short plan for you to approve |
| 2. Keys needed | You get a list of each API key, the job it does, where to get it, what it costs and how to limit it |
| 3. Add keys | You paste each key into Cloudflare's own page, then click a button to check they all work |
| 4. Build | Claude builds it from a starter that already has the schedule, practice run and error email in place |
| 5. Test | A practice run, then one real run, then the schedule takes over |

Claude stops at the end of each stage for you to check.

## Install

You need [Claude Code](https://code.claude.com/docs/en/overview). We run it in [Originate Terminal](https://github.com/Originate-Group/originate-terminal), our free app, which puts a browser beside the conversation.

Then ask Claude:

> Install the create-automation skill from github.com/Originate-Group/create-automation

## Use

In a new folder, type `/create-automation`, or describe what you want, such as "every Monday, tell me what my competitors did and what it means for my sales".

## How your keys stay safe

- Claude refers to keys by name, and the skill tells it never to ask for a value.
- You paste keys straight into Cloudflare's secrets page, where nobody can read them back.
- The job's test page checks each key and shows only "working" or "refused".
- `scripts/scan-secrets.sh` looks for anything that resembles a key before code gets pushed.

This repository contains no keys or account details. You are responsible for your own keys, your own spending and following the rules that apply to your outreach. See `references/rules.md`.

## What's inside

| Path | What it is |
|---|---|
| `SKILL.md` | The five stages Claude follows |
| `references/` | Services and keys, Cloudflare setup and zones, data and outreach rules, troubleshooting |
| `scripts/` | Scan for leaked keys before pushing code |
| `templates/worker/` | A starter with schedule, test page, practice run, limit and summary email |
| `examples/rival-rag/` | A worked example of an agent: finds out what your competitors did each week and emails you a fun tabloid newspaper, with every story checked against its source |
| `examples/prospect-scout/` | A worked example of a script with AI steps: finds businesses, tests website speed, enriches slow ones with Apollo, adds them to a CRM and emails you |

## Licence

MIT. Made by [Originate](https://weareoriginate.com).
