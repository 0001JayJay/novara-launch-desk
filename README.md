# Novara Launch Desk

A full-stack launch-planning and final website review workspace for NOVARA DIGITAL. It accepts a launch brief and one or more website URLs (one per line), streams a tool-using OpenAI Agents SDK run, and returns a prioritized release plan, evidence-aware website review, risk register, owner checklist, and email/WhatsApp drafts.

## Architecture

- `src/` — React + Vite frontend.
- `server/index.ts` — Express API and Server-Sent Events transport.
- `server/agent.ts` — focused Agents SDK agent and operating instructions.
- `server/tools/` — tools for safe public-HTTPS HTML inspection, task extraction, readiness scoring, owner checklist and channel copy.
- `tests/` — tool unit tests and a real streamed API smoke test.

The API key is read only by the server. It is never sent to the browser.

## Requirements

- Node.js 20+ and npm
- An OpenAI API key with API billing/usage enabled and access to the configured model
- Outbound network access from the server process to the OpenAI API

## Local setup

```bash
npm install
cp .env.example .env
```

Open `.env` and set `OPENAI_API_KEY` to your secret API key. Do not commit `.env`; do not put the key in a `VITE_` variable.

Start both servers:

```bash
npm run dev
```

Frontend: http://localhost:5173  
API health: http://localhost:8787/api/health\n\nFor a production-style local preview, run `npm run build` then `npm start`; the Express server serves `dist/` and the API from the same origin.

The health endpoint only confirms the local server and key presence; it does not prove API connectivity.

## Real streamed API verification

With the dev servers running and a valid key configured:

```bash
npm run test:e2e
```

The test posts a realistic launch brief to `/api/launch/stream`, reads the stream to completion, and fails unless it receives:
- at least one `tool_progress` event originating from an Agents SDK tool-call event;
- at least one `text_delta` from a model output delta;
- a final `done` event.

This requires real outbound API access, valid account/model permissions and available API quota. A successful Vite startup or `/api/health` response is not an end-to-end pass. If it fails, inspect the API server terminal for DNS, TLS, proxy, key, quota or model-access errors. Run the server in a normal Node runtime with outbound internet, not an isolated shell without network access.

## Tests and build

```bash
npm test
npm run build
```

## Agent behavior

The agent is instructed to call all four tools on every launch review. It must:
- label unverified website checks as needing verification;
- not infer that a URL was visited merely because it was supplied;
- distinguish launch blockers from optional polish;
- state risk severity, likelihood, mitigation and suggested owner;
- draft only, never send outreach or publish changes.

### Extending the agent

1. Add a typed Zod-schema tool in `server/tools/`.
2. Export it from that module.
3. Add it to the `tools` array in `server/agent.ts`.
4. Add a unit test.
5. If it changes the user-visible contract, update the frontend renderer and this README.

For specialist agents, define focused `Agent` instances and add them as handoffs or agent-as-tool workflows only when there is a clear ownership boundary. Keep a single orchestrator for the current workflow.

## Validation checklist

### Agent behavior
- [ ] Uses task extraction, readiness rubric, owner checklist and channel-copy tools.
- [ ] Produces P0/P1/P2 priorities and a go/no-go recommendation.
- [ ] Separates observed evidence from assumptions and recommendations.
- [ ] Flags missing audience, assets, constraints, owners, success metrics and rollback plan.
- [ ] Does not invent client facts, outcomes, pricing or testimonials.
- [ ] Produces email and WhatsApp drafts with editable placeholders.

### Website review
- [ ] All website URLs are included in the brief (one per line) and each is inspected separately.
- [ ] Screenshots/source files or a browser-enabled inspection are provided before claiming visual or functional verification.
- [ ] Mobile, navigation, forms, links, CTA, SEO, accessibility and performance checks are explicitly marked verified or unverified.
- [ ] No external changes are made by the agent.

### Frontend flow
- [ ] User can enter project, business, brief, audience, date, constraints, assets, URL and channels.
- [ ] Run button validates required brief.
- [ ] Progress and text deltas stream into the UI.
- [ ] API failures appear as actionable errors.
- [ ] Key is never exposed to the browser.

### Tool outputs
- [ ] Task extraction returns IDs, priority, owner and dependencies.
- [ ] Readiness tool returns a weighted score and evidence gaps.
- [ ] Checklist includes owners, due points and acceptance criteria.
- [ ] Copy tool returns channel-specific copy and safety guardrails.

### Release gate
- [ ] `npm test` passes.
- [ ] `npm run build` passes.
- [ ] `npm run test:e2e` passes against a live API key and confirms tool + text events.
- [ ] Review trace in the OpenAI dashboard before production rollout.

## Model and SDK guidance

This starter uses the current TypeScript Agents SDK (`@openai/agents`) and its `run(..., { stream: true })` event iterator. It uses the SDK's tool-call and raw text-delta events; no Assistants API or legacy Chat Completions scaffolding is used. The default model is `gpt-6.2-sol`, configurable with `OPENAI_MODEL`. Check the [model catalogue](https://developers.openai.com/api/docs/models) and select a model enabled for your API project.

The normal server-side Agents SDK path includes tracing. See [Agents SDK quickstart](https://developers.openai.com/api/docs/guides/agents/quickstart), [streaming](https://openai.github.io/openai-agents-js/guides/streaming/), and [tracing](https://developers.openai.com/api/docs/guides/agents/integrations-observability/).

## Current limitations

- This starter accepts website URLs and text asset inventories. It does not itself crawl pages, execute browser interactions, ingest arbitrary file uploads, or capture screenshots. Provide screenshots, pasted page content or add a browser/file-ingestion tool before marking visual/functional checks verified.
- No client data is persisted between server restarts.
- Email/WhatsApp are drafts only; no messages are sent.
