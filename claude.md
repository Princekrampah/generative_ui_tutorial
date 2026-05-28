# CLAUDE.md — Interactive Generative UI Agent for Supermarket Sales

This file is the operating manual for Claude Code while working in this repository. Read it in full before touching any code.

## What we're building

A chat application that lets a user analyze `backend/dataset/supermarket_sales.csv` by talking to an agent. The agent responds with **declarative generative UI** — dashboards, charts, tables, and cards composed from a fixed component catalog using the A2UI spec — instead of plain text.

This is the **declarative** point on the generative-UI spectrum:
- not Controlled (one component per tool call),
- not Open-ended (free-form HTML/JSX from the model),
- but Declarative: the agent picks components from a catalog we own, snaps them into a schema, and binds CSV-derived data into them.

The user can ask things like:
- "Show me the sales dashboard."
- "Compare revenue across the three branches."
- "Which product line has the best margin in Naypyitaw?"
- "Plot daily revenue over time."
- "Give me the top 10 transactions by total."

The agent answers with rendered UI inside the chat, not paragraphs of numbers.

## Stack — non-negotiable

| Layer | Technology |
|---|---|
| Backend | Python 3.11, FastAPI, LangGraph, AG-UI (`ag_ui_langgraph`), CopilotKit middleware (`copilotkit`), `pandas` for data, `pydantic` for schemas |
| LLM | Anthropic `claude-opus-4-6` by default, configurable via `ANTHROPIC_MODEL` env var |
| Frontend | Next.js 15 (App Router), React 19, TypeScript, CopilotKit React (`@copilotkit/react-core/v2`), `@copilotkit/a2ui-renderer`, `@copilotkit/runtime/v2`, `recharts`, Tailwind |
| Orchestration | Docker Compose with two services (`backend`, `frontend`) on a shared network |

Do **not** swap in alternative agent frameworks (no plain OpenAI SDK, no raw LangChain, no Vercel AI SDK chat). The L4 notebook pattern is the source of truth: LangGraph agent → AG-UI FastAPI endpoint → CopilotKit runtime in Next.js API route → CopilotKit React with A2UI catalog.

## Repository layout (target state)

```
interactive_agent_uis/
├── claude.md                       ← this file
├── ROADMAP.md                      ← phased plan; mark phases done as you go
├── docker-compose.yml
├── .env.example                    ← ANTHROPIC_API_KEY etc.
├── backend/
│   ├── Dockerfile
│   ├── pyproject.toml              ← or requirements.txt; pick one and stick with it
│   ├── .python-version
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                 ← FastAPI app, AG-UI endpoint mounted at /
│   │   ├── agent.py                ← LangGraph agent, system prompt, tool wiring
│   │   ├── catalog.py              ← CATALOG_ID + SURFACE_ID constants, fixed schemas
│   │   ├── data.py                 ← pandas loader, cached DataFrame, helpers
│   │   ├── tools/
│   │   │   ├── __init__.py
│   │   │   ├── summary.py          ← get_dataset_summary
│   │   │   ├── aggregate.py        ← get_sales_by_dimension, get_sales_over_time
│   │   │   ├── rank.py             ← get_top_products, get_top_transactions
│   │   │   ├── filter.py           ← filter_transactions
│   │   │   └── fixed_views.py      ← display_branch_comparison (fixed A2UI schema)
│   │   └── settings.py             ← pydantic-settings: model name, csv path, log level
│   └── dataset/
│       └── supermarket_sales.csv
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── next.config.ts
    ├── tsconfig.json
    ├── tailwind.config.ts
    ├── postcss.config.js
    ├── src/
    │   ├── app/
    │   │   ├── layout.tsx          ← wraps children in CopilotKit provider
    │   │   ├── page.tsx            ← renders <CopilotChat /> + suggestion hooks
    │   │   ├── globals.css
    │   │   └── api/
    │   │       └── copilotkit/
    │   │           └── route.ts    ← CopilotRuntime endpoint, a2ui injection
    │   ├── catalog/
    │   │   ├── definitions.ts      ← Zod schemas for every component
    │   │   └── renderers.tsx       ← React renderers + createCatalog()
    │   └── hooks/
    │       └── use-example-suggestions.ts
    └── .env.local.example
```

## How the pieces connect (read this before coding)

1. **CSV → pandas DataFrame.** `backend/app/data.py` loads `dataset/supermarket_sales.csv` once at startup, parses `Date` as datetime, exposes a module-level `get_df()` accessor. Every tool reads from this in-memory frame; no per-call disk I/O.

2. **Tools are LangChain `@tool`s.** Each one takes typed args (Pydantic models or simple primitives), returns either:
   - a **JSON string** of plain data → the agent then calls `generate_a2ui` to visualize it (dynamic schema path), or
   - an **A2UI operations payload** built via `copilotkit.a2ui.render(...)` → the frontend renders the predefined layout directly (fixed schema path).

3. **The agent decides which tool, then which visualization.** System prompt tells it: for any data-shaped question, first fetch data with a `get_*` tool, then call `generate_a2ui` to render a dashboard. `generate_a2ui` is injected automatically by `CopilotKitMiddleware` — do not implement it manually. For branch-vs-branch comparisons, prefer the fixed `display_branch_comparison` tool.

4. **CopilotKit runtime in Next.js.** The frontend hosts `/api/copilotkit/route.ts` which creates a `CopilotRuntime` with `a2ui: { injectA2UITool: true }` and proxies to the FastAPI backend at `http://backend:8000` (Docker network) or `http://localhost:8000` (local dev).

5. **Catalog registered in the layout.** `<CopilotKitProvider a2ui={{ catalog: supermarketCatalog }}>` connects the agent's A2UI output to the React renderers in `src/catalog/renderers.tsx`.

## Component catalog — what the agent has to work with

Start from the L4 "demonstration" catalog and adapt it for sales analytics. Final set:

**Layout & containers**: `Title`, `Text`, `Divider`, `Card`, `DashboardCard`, `Row`, `Column`, `List`, `Tabs`
**Data display**: `Metric`, `Badge`, `DataTable`
**Charts**: `PieChart`, `BarChart`, `LineChart` ← add this one; L4 didn't have it but sales-over-time needs it
**Interactive**: `Button` (dispatches actions back to the chat)

Keep the Zod definitions in `definitions.ts` and the renderers in `renderers.tsx`. Use `createCatalog(definitions, renderers, { catalogId: "copilotkit://supermarket-sales-catalog", includeBasicCatalog: false })`. The `catalogId` string must match the constant in `backend/app/catalog.py`.

## Coding conventions

- **Python**: type hints everywhere, `from __future__ import annotations` at the top of every module, Pydantic models for any tool input that has more than two fields, `logging` over `print`.
- **TypeScript**: strict mode on, no `any` in the catalog files (renderers are type-checked against the Zod schemas via `CatalogRenderers<Definitions>`), `import type` for type-only imports.
- **Commits**: short, descriptive, present-tense. No "AI-generated" attributions. No `git add .` — stage files deliberately.
- **No code-snippet edits inside markdown**: ROADMAP.md is for tracking progress, not for storing canonical code. Code lives in source files.

## Definition of done — per phase

A phase is done when:
1. Code is written, runs without errors locally,
2. Smoke-tested against the CSV (a sample prompt produces a rendered UI surface in the browser),
3. `ROADMAP.md` checkbox flipped to `[x]`,
4. Brief note added under the phase explaining anything non-obvious or any deviation from the plan.

Do **not** mark a phase done if `generate_a2ui` returns an error, if a renderer throws in React, or if the docker-compose stack doesn't come up cleanly with `docker compose up`.

## Things to watch out for (lessons from L4)

- After a tool call, the agent **must not** repeat or summarize the data in its text response. The system prompt enforces this. If you see the agent narrating the metrics in chat after rendering them, the system prompt has drifted — fix it.
- `useSingleEndpoint={false}` on the CopilotKit provider — same as L4. The runtime is at `/api/copilotkit`, not directly at the agent URL.
- The A2UI middleware uses **two** layers of tool calls (outer dispatch, inner payload). You don't implement either — just trust `CopilotKitMiddleware()` to wire them.
- `MemorySaver()` as the checkpointer is fine for now. Don't introduce Postgres-backed checkpointing in this iteration.
- The CSV uses `M/D/YYYY` date format. `pd.to_datetime(df["Date"], format="%m/%d/%Y")` — don't let pandas guess.

## What we are not building right now

- Authentication. Single-user local app.
- Persistence beyond the in-memory DataFrame and LangGraph's in-memory checkpointer.
- Streaming file uploads. The CSV is fixed at the path above.
- Tests. Smoke-test by talking to the agent in the browser. Add pytest later if scope grows.
- Production deployment. Docker Compose is for local development.

When in doubt, mirror the L4 notebook pattern. It is the reference implementation.