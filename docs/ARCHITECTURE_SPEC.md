# Counterpoint — Architecture Specification

**Version:** `2026-12-25.1`  
**Stack:** React 19 + TypeScript + Vite · FastAPI + Python · SQLite (WAL) · Groq · Gemini · Tavily

---

## 1. Data Models

### `User`
| Field | Type | Notes |
|---|---|---|
| `id` | `integer` | Primary key |
| `email` | `string` | Unique account identifier |

### `Decision`
| Field | Type | Notes |
|---|---|---|
| `id` | `integer` | Primary key |
| `created_at` | `integer` | Unix epoch seconds |
| `topic` | `string` | 12–1200 chars |
| `criteria` | `string[]` | 1–8 criteria |
| `options` | `string[]` | 0 or 2–5 options |
| `mind_changer` | `string` | Falsification condition (≤ 400 chars) |
| `context` | `string` | Personal/document context (≤ 12,000 chars) |
| `weights` | `Record<string, 1\|2\|3>` | Per-criterion importance weights |
| `image_analysis` | `string?` | Gemini visual evidence summary |
| `image_name` | `string?` | Attached image filename (bytes not persisted) |
| `framing` | `string?` | Framing agent output |
| `research_review` | `string?` | Evidence review notes |
| `for` / `against` | `string` | Parallel advocate arguments |
| `red_team` | `string?` | Critical reviewer blind spots |
| `scorecard` | `ScorecardRow[]` | `{ option, criterion, score (0–5\|null), reasoning, sources[] }` |
| `weighted_totals` | `WeightedTotal[]` | Deterministic weighted fit per option |
| `confidence` | `"Low"\|"Medium"\|"High"` | Judge confidence rating |
| `verdict` | `string` | Final synthesis recommendation |
| `change_triggers` | `string[]` | Conditions that reverse the verdict |
| `sources` | `Source[]` | Verified Tavily web citations |
| `revisit_at` | `integer?` | Optional Unix timestamp for revisit reminder |
| `outcome` | `Outcome?` | `{ choice, notes, usefulness, source_trust, updated_at }` |

### `ParsedDocument` (`POST /api/documents/parse`)
| Field | Type | Notes |
|---|---|---|
| `filename` | `string` | Sanitized basename |
| `mime_type` | `string` | `application/pdf`, `text/plain`, `text/markdown`, `text/csv`, `application/json` |
| `size_bytes` | `integer` | Hard limit 5 MB (5,242,880 bytes) |
| `char_count` | `integer` | Extracted characters (capped at 12,000) |
| `word_count` | `integer` | Whitespace-delimited word count |
| `page_count` | `integer` | 1 for text formats; detected pages for PDF |
| `preview` | `string` | First 400 characters |
| `extracted_text` | `string` | Sanitized text payload |
| `warnings` | `string[]` | Truncation or fallback notices |

### `AgentReviewResult` (`POST /api/agent/review`)
| Field | Type | Notes |
|---|---|---|
| `status` | `"completed"\|"failed"` | Final loop outcome |
| `iterations` | `integer` | Executed tool calls |
| `max_iterations` | `integer` | Bounded cap (1–5, default 4) |
| `steps` | `AgentStep[]` | `{ iteration, state, tool, summary, ok }` |
| `synthesis` | `object` | `{ summary, gaps[], recommendations[] }` |

---

## 2. API Contract

| Method | Path | Auth | Request | Response / Status |
|---|---|---|---|---|
| `GET` | `/api/health` | Public | — | `200` health payload |
| `GET` | `/api/auth/me` | Cookie | — | `200 { user: User \| null }` |
| `POST` | `/api/auth/signup` | Public | `{ email, password }` | `200 { user }` / `400, 409, 429` |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | `200 { user }` / `401, 429` |
| `POST` | `/api/auth/logout` | Cookie | — | `200` clears session cookie |
| `GET` | `/api/insights` | Cookie | — | `200 { decisions, outcomes, revisits_due, activity }` |
| `GET` | `/api/decisions` | Cookie | `?limit=20&offset=0` | `200 { decisions[], total, outcomes }` |
| `GET` | `/api/decisions/{id}` | Cookie | — | `200 Decision` / `404` |
| `PATCH` | `/api/decisions/{id}/revisit` | Cookie | `{ revisit_at }` | `200` updated decision |
| `PATCH` | `/api/decisions/{id}/outcome` | Cookie | `OutcomeRequest` | `200` updated decision |
| `POST` | `/api/frame` | Cookie | `FrameRequest` | `200` suggested options |
| `POST` | `/api/debate?stream=true` | Cookie | `DebateRequest` | `200 application/x-ndjson` stream of `stage`/`result`/`error` events |
| `POST` | `/api/documents/parse` | Cookie | `multipart/form-data (file)` | `200 ParsedDocument` / `400` validation error |
| `GET` | `/api/agent/tools` | Public | — | `200 { tools: [{ name, description }] }` |
| `POST` | `/api/agent/review` | Cookie | `{ decision_id, max_iterations?, tool_plan? }` | `200 AgentReviewResult` / `404` |

---

## 3. End-to-End Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant UI as React 19 UI
    participant API as FastAPI Backend
    participant Doc as Document Parser
    participant Agents as Debate Pipeline (Groq/Gemini/Tavily)
    participant Loop as Bounded Agent Loop
    participant DB as SQLite (WAL)

    User->>UI: Upload PDF/TXT/MD/CSV + enter topic & criteria
    UI->>API: POST /api/documents/parse (multipart)
    API->>Doc: Validate MIME/size (<= 5 MB) & extract text
    Doc-->>API: ParsedDocument (text, preview, warnings)
    API-->>UI: 200 ParsedDocument

    User->>UI: Submit decision brief
    UI->>API: POST /api/debate?stream=true
    API->>Agents: Frame -> Visual -> Search -> Advocates -> Red-Team -> Scorecard -> Judge
    Agents-->>API: Stage progress events + validated citations
    API-->>UI: NDJSON stage events (streaming progress)
    API->>DB: Persist decision + analysis_traces
    API-->>UI: NDJSON result event (Decision)

    User->>UI: Click "Run agent audit"
    UI->>API: POST /api/agent/review { decision_id, max_iterations: 4 }
    API->>DB: Load saved decision
    API->>Loop: PLANNING -> TOOL_CALL -> OBSERVING -> SYNTHESIZING
    Loop-->>API: AgentReviewResult (steps, gaps, recommendations)
    API-->>UI: 200 AgentReviewResult
```

---

## 4. Design System & Audit Alignment

- **Unslop:** No purple gradients, neon glows, or decorative filler cards; 1px structural borders and restrained neutral surface hierarchy using existing CSS variables (`--ink`, `--muted`, `--line`, `--surface`, `--bg`).
- **Astryx:** Consistent spacing scale, readable line lengths (`max-width: 54ch`), tabular numerals for metrics/dates/pagination, responsive breakpoints (`<= 900px` switches to collapsible drawer + bottom mobile nav).
- **Hallmark / `sloplint`:** Structured CSS grids (`overview-stats-grid`, `overview-panels`, `history-grid`), clean semantic landmarks (`nav`, `main`, `header`, `role="search"`), zero inline clutter.
- **Hairline:** Lightweight cursor-reactive 1px isometric SVG accent (`HairlineIsoAccent.tsx`) representing opposing advocate planes converging at a judge node.
- **21st MCP:** Clean, modular React 19 components across `layout/`, `history/`, `decision/`, and `results/`.
