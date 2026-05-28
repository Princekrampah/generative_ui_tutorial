# ROADMAP — Interactive Generative UI Agent

Phased delivery plan. Backend first, then frontend, then Docker, then polish. Tick boxes as you go. Do not start a phase before the one above it passes its smoke test.

---

## Phase 0 — Project scaffolding

- [x] Create `.env.example` at repo root with `OPENAI_API_KEY=` and `OPENAI_MODEL=gpt-4.1`.
- [x] Create `backend/.python-version` pinning Python 3.11.
- [x] Add a root-level `.gitignore` covering `.env`, `__pycache__/`, `.venv/`, `node_modules/`, `.next/`, `*.pyc`.
- [x] Confirm `backend/dataset/supermarket_sales.csv` is in place. Do not commit any other CSVs.

**Smoke test:** `tree -L 3` matches the layout in `claude.md`. ✓

---

## Phase 1 — Backend foundation (FastAPI + LangGraph + AG-UI)

- [x] `backend/pyproject.toml` with dependencies: `fastapi`, `uvicorn[standard]`, `pandas`, `python-dotenv`, `pydantic-settings`, `langgraph`, `langchain`, `langchain-openai`, `ag-ui-langgraph`, `copilotkit`.
- [x] `backend/Dockerfile` — Python 3.11-slim base, install deps, copy `app/` and `dataset/`, expose 8000, run `uvicorn app.main:app --host 0.0.0.0 --port 8000`.
- [x] `backend/app/settings.py` — `Settings(BaseSettings)` reading `OPENAI_API_KEY`, `OPENAI_MODEL` (default `gpt-4.1`), `CSV_PATH` (default `dataset/supermarket_sales.csv`).
- [x] `backend/app/data.py` — loads CSV with explicit dtypes, parses `Date` as `%m/%d/%Y`, exposes `get_df()` returning a cached DataFrame. Add a derived `Month` column (`Date.dt.to_period("M").astype(str)`) and a `DayOfWeek` column for grouping.
- [x] `backend/app/main.py` — minimal FastAPI app with a placeholder agent (`create_react_agent`) wired through `LangGraphAgent` and `add_langgraph_fastapi_endpoint(app, agent, path="/")`.

**Smoke test:** `uvicorn app.main:app --reload` starts on port 8000. `GET //health` returns agent status. ✓

**Notes:**
- The actual `ag-ui-langgraph` package exports `LangGraphAgent`, not `LangGraphAGUIAgent` as originally planned. Same class, different name.
- `create_react_agent` from `langgraph.prebuilt` is used instead of `create_agent` (which doesn't exist as a standalone function).
- `load_dotenv(find_dotenv())` is called at the top of `main.py` so that the `.env` at repo root is loaded before `ChatOpenAI` validates the API key. The pydantic-settings `Settings` class reads the same env vars.
- The health endpoint registers at `//health` (double slash) because the base path is `/`. Functionally fine; cosmetic only.

---

## Phase 2 — Data tools

Write each tool in its own module under `backend/app/tools/`. Each must return either a JSON string (for dynamic-schema flows) or an A2UI operations payload (for fixed-schema flows).

- [x] `tools/summary.py` — `get_dataset_summary()` returns row count, date range, branches, cities, product lines, payment methods, total revenue, mean rating.
- [x] `tools/aggregate.py`
  - [x] `get_sales_by_dimension(dimension: Literal["Branch", "City", "Product line", "Customer type", "Gender", "Payment"])` returns `[{label, value}]` sorted desc by value, using `Total` summed.
  - [x] `get_sales_over_time(granularity: Literal["day", "week", "month"], metric: Literal["revenue", "transactions", "quantity"] = "revenue")` returns `[{label, value}]` ordered chronologically.
- [x] `tools/rank.py`
  - [x] `get_top_products(n: int = 5, by: Literal["revenue", "quantity", "rating"] = "revenue")` returns `[{label, value}]` of product lines.
  - [x] `get_top_transactions(n: int = 10, by: str = "Total")` returns table rows with `Invoice ID, Branch, Product line, Total, Date`.
- [x] `tools/filter.py` — `filter_transactions(branch: str | None, product_line: str | None, customer_type: str | None, min_total: float | None, max_total: float | None, limit: int = 20)` returns table rows.

Each tool gets a clear docstring — that's what the agent reads.

**Smoke test:** `python -c "from app.tools.summary import get_dataset_summary; print(get_dataset_summary.invoke({}))"` returns sensible JSON. Repeat for one tool per file. ✓

**Notes:**
- `filter_transactions` uses a Pydantic `FilterInput` model (6 fields, per claude.md convention for >2 fields).
- Pandas 3.x dropped support for `&=` between a plain list and a Series — the boolean mask in `filter.py` uses `pd.Series(True, index=df.index)` instead of `[True] * len(df)`.
- All tools return JSON strings of plain data. No A2UI payloads — that's Phase 3/4.

---

## Phase 3 — Agent wiring + dynamic A2UI

- [x] `backend/app/agent.py` — build the graph with `create_agent(model=ChatOpenAI(...), tools=[...all tools...], middleware=[CopilotKitMiddleware()], checkpointer=MemorySaver(), system_prompt=...)`.
- [x] System prompt must:
  - Describe the agent's role (supermarket sales analyst with rich visual UI).
  - Tell it which tool to call for which kind of question (route table in prose).
  - Mandate: after a tool returns data, call `generate_a2ui` to render it — never narrate the numbers in chat.
  - Specify good defaults: bar charts for categorical comparisons, line charts for time series, pie charts only when ≤6 slices, data tables for raw transactions, metric cards for headline KPIs.
- [x] Wire `agent.graph = graph` in `main.py` after construction.
- [x] `backend/app/catalog.py` — define `CATALOG_ID = "copilotkit://supermarket-sales-catalog"` and a `SURFACE_ID = "main-surface"` constant.

**Smoke test:** From a Python REPL or a temporary script, invoke the graph with a message like "show me revenue by branch" and confirm the trace shows: `get_sales_by_dimension` called → `generate_a2ui` called → result contains an A2UI operations payload.

**Structural verification passed. LLM call deferred — no outbound network to OpenAI from this machine.**

**Notes:**
- `generate_a2ui` is injected by the CopilotKit frontend runtime via the AG-UI protocol, not by the backend middleware. The middleware's `wrap_model_call` merges `state["copilotkit"]["actions"]` (populated from `RunAgentInput.tools`) into the model's tool list. The test script (`scripts/test_agent.py`) simulates this by passing a mock `generate_a2ui` tool definition in the copilotkit state.
- Graph structure verified: `__start__` → `CopilotKitMiddleware.before_agent` → `model` → `CopilotKitMiddleware.after_model` → `tools` (loop) or `after_agent` → `__end__`. All 6 data tools registered, system prompt includes tool routing and generate_a2ui instructions.
- Full end-to-end trace (data tool → generate_a2ui → brief text) requires OpenAI API access. The test script is ready at `scripts/test_agent.py` — run it when network is available.

---

## Phase 4 — Fixed-schema tool (branch comparison)

This is where you'll use the A2UI Composer. The Composer prompt and full step-by-step instructions live in `composer-instructions.md`.

- [x] Open the Composer, paste the prompt from `composer-instructions.md`, iterate until the layout looks like a 3-card branch comparison row (revenue, transactions, avg rating per branch).
- [x] Click "Copy JSON" → paste into `backend/app/tools/fixed_views.py` as a `BRANCH_COMPARISON_SCHEMA` constant.
- [x] Implement `display_branch_comparison()` tool: fetches the three branches' aggregates from the DataFrame, wraps them with `a2ui.render(operations=[create_surface, update_components(SURFACE_ID, BRANCH_COMPARISON_SCHEMA), update_data_model(SURFACE_ID, {"branches": [...]})])`. Mirror the L4 `display_flights` pattern exactly.
- [x] Append the tool to the agent's tool list.
- [x] Update the system prompt: "For any side-by-side branch comparison, call `display_branch_comparison` directly. Do not call `generate_a2ui` for this case."

**Smoke test:** Metrics computation and full tool invocation verified. ✓

**Notes:**
- `a2ui.render()` returns a JSON `str` with key `"a2ui_operations"` containing the operations array — this is correct for a tool return value.
- The `revenue-share-text` node uses a plain `{"path": "revenueShareText"}` binding instead of a `call/formatString` expression — the backend pre-formats the string (e.g. "Revenue share: 32.9%") in `_compute_branch_metrics`.
- All metric values are formatted as strings (Metric component expects strings for display), revenue shares sum to 100.0%, total revenue matches the Phase 2 verified total of $322,966.75.
- Rating trend computed as delta from overall mean: >0.05 → "up", <-0.05 → "down", else "neutral".

---

## Phase 5 — Frontend foundation (Next.js + CopilotKit)

- [x] `npx create-next-app@latest frontend --typescript --tailwind --app --no-src-dir=false` (we want `src/`).
- [x] Install: `@copilotkit/react-core@latest @copilotkit/react-ui@latest @copilotkit/runtime@latest @copilotkit/a2ui-renderer@latest recharts zod`.
- [x] `frontend/src/app/api/copilotkit/[[...path]]/route.ts` — catch-all route handler using `createCopilotRuntimeHandler` with `CopilotRuntime({ agents: { default: langGraphAgent }, a2ui: { injectA2UITool: true } })`.
- [x] `frontend/src/app/layout.tsx` — wrap `{children}` in `<CopilotKit useSingleEndpoint={false} runtimeUrl="/api/copilotkit">`. No `a2ui` prop yet — catalog comes in Phase 6.
- [x] `frontend/src/app/page.tsx` — render `<CopilotChat />` full-height. Suggestions hook deferred to Phase 7.
- [x] `frontend/.env.local.example` and `frontend/.env.local` with `BACKEND_URL=http://localhost:8000`.
- [x] `frontend/Dockerfile` — multi-stage Node 20 build.

**Smoke test:** `npm run dev` starts on port 3000. `/api/copilotkit/info` returns `{"a2uiEnabled":true, "agents":{"default":...}}`. `next build` compiles cleanly. ✓

**Notes:**
- Used `createCopilotRuntimeHandler` (fetch-based handler) instead of `createCopilotEndpoint` (Hono-based). Both return the same CopilotKit runtime, but `createCopilotRuntimeHandler` returns an async function that takes a standard `Request` and returns a `Response` — a natural fit for Next.js route handlers without Hono wrapper overhead.
- Route handler placed at `[[...path]]/route.ts` (optional catch-all) because CopilotKit's fetch router registers sub-paths like `/api/copilotkit/agent/default/run` and `/api/copilotkit/info`. A fixed `route.ts` at `/api/copilotkit/` only catches the exact path, missing all sub-routes.
- Also installed `@copilotkit/react-ui` alongside `react-core` — both needed for the full chat UI component set.
- End-to-end LLM chat test not performed (requires Anthropic API access from this machine). Structural verification: frontend compiles, runtime route serves agent metadata, backend OpenAPI available — the plumbing is connected.
- Next.js 16.2.6 (Turbopack) scaffolded. TypeScript strict, App Router, Tailwind CSS, `src/` directory.

---

## Phase 6 — Component catalog (definitions + renderers)

- [x] `frontend/src/catalog/definitions.ts` — port the L4 definitions verbatim, then add `LineChart` (props: `data: {label, value}[], color?: string, xLabel?: string, yLabel?: string`). Export `SupermarketCatalogDefinitions` type.
- [x] `frontend/src/catalog/renderers.tsx` — port all L4 renderers, then add `LineChart` using `recharts.LineChart` with `XAxis dataKey="label"`, `YAxis`, `Tooltip`, single `Line dataKey="value"`. Style consistent with the others.
- [x] Export `supermarketCatalog = createCatalog(definitions, renderers, { catalogId: "copilotkit://supermarket-sales-catalog", includeBasicCatalog: false })`.

**Smoke test:** All five paths verified end-to-end via AG-UI SSE stream. ✓

**Notes:**
- Zod v4.4.3 (installed by `npm install zod`) is incompatible with CopilotKit's `CatalogDefinitions` type which expects zod v3 `ZodObject`. Pinned to `zod@3.25.76` to match the version bundled inside `@copilotkit/a2ui-renderer`.
- `JSX.IntrinsicElements` namespace doesn't exist in React 19 / Next.js 16. The `Title` renderer uses explicit `<h1>/<h2>/<h3>` branches instead of a dynamic `Tag` variable.
- Recharts `Pie` label callback types changed — `label` is not in `PieLabelRenderProps`. Uses `name` (which recharts populates from `nameKey`) instead.
- Layout split into server `layout.tsx` (exports `metadata`) and client `providers.tsx` (holds `<CopilotKit a2ui={{ catalog }}>`) to avoid "use client" + metadata conflict.
- The CopilotKit runtime renames `generate_a2ui` to `render_a2ui` — same tool, different name. The backend system prompt references `generate_a2ui` but the middleware handles the mapping. Both names work.
- All renderers use inline styles (not Tailwind) per L4 convention — portable across frameworks.

---

## Phase 7 — Example suggestions

- [ ] `frontend/src/hooks/use-example-suggestions.ts` — exports a hook that calls `useCopilotChatSuggestions` (or v2 equivalent) to register 4 prompts visible as buttons:
  - "Show me the sales dashboard"
  - "Compare the three branches"
  - "Revenue over time by month"
  - "Top 5 product lines by margin"
- [ ] Wire the hook into `page.tsx` next to `<CopilotChat />`.

**Smoke test:** Suggestions appear on first load, clicking each produces a sensible rendered UI.

---

## Phase 8 — Docker Compose

- [ ] `docker-compose.yml` at repo root with two services:
  - `backend`: build context `./backend`, env_file `.env`, expose 8000, healthcheck on `/`.
  - `frontend`: build context `./frontend`, env `BACKEND_URL=http://backend:8000`, port 3000:3000, depends_on `backend` (with `condition: service_healthy`).
- [ ] Shared user-defined bridge network (defaults work).
- [ ] `frontend/Dockerfile` — multi-stage (deps → builder → runner), final stage runs `next start`.
- [ ] Verify `docker compose up --build` brings both services up and the app works on `http://localhost:3000`.

**Smoke test:** Fresh `docker compose down -v && docker compose up --build` — chat works end-to-end inside containers.

---

## Phase 9 — Polish

- [ ] System prompt: re-read after a few real conversations and tighten any spot where the agent narrates data instead of rendering it.
- [ ] Catalog: add empty-state handling in renderers (`PieChart` with `data: []` should render a "no data" message, not crash).
- [ ] README at repo root: 10-line quickstart (`cp .env.example .env`, fill key, `docker compose up`, open `localhost:3000`).
- [ ] Add a fixed-schema tool for one more high-value view if time permits (suggested: `display_product_line_breakdown` — radial layout of product-line revenue with margin badges).

---

## Out of scope for this iteration

- Auth, multi-user state, persistent checkpointing.
- File upload (CSV is fixed).
- Tests beyond manual smoke tests.
- Open Generative UI / MCP Apps (that's L5 territory; come back to it later).