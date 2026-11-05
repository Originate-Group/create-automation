# The Rival Rag

A worked example of an agentic automation. Every Monday an AI agent finds out what your competitors did that week and what it means for your sales, then emails you the news as a fun tabloid newspaper. It only reads public pages and never contacts anyone.

The model gets a goal and tools through OpenRouter, and chooses each step itself. The parts worth copying into your own agent:

- `src/agent.ts`: the loop, with limits on steps, spend and time, and a rule that it can't finish before it has looked properly
- `src/tools.ts`: the tools, and `fileStory`, a fact check in code that refuses any story whose quoted line or numbers aren't on a page the agent read
- `src/tabloid.ts`: the email, which prints a model's words only after escaping them

Change your rivals and your business description in `src/config.ts`. The rivals listed there are made up.

Costs: our first two full issues cost 72 US cents and US$1.03 on OpenRouter, plus Apollo credits for any rival the agent looks up, and the Workers Paid plan. Read `../../references/rules.md` before you repeat anything from the paper.
