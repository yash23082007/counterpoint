# Component Inventory & Migration Plan (G.1)

**Project:** Counterpoint Frontend Reconstruction  
**Date:** 2026-12-24  
**Status:** Pre-approval — no code changes yet  
**Backend:** Keep FastAPI unchanged; no breaking /api changes

---

## 1. Screen/Flow → React 19 Component Map

### 1.1 Public Landing Page & Sample Brief
**Current:** `src/landing.ts` (331 lines) + `src/landing.css` (242 lines)

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `LandingPage` | — | theme | localStorage | Public landing hero, features, footer disclosures |
| `LandingHero` | — | — | — | Headline, "Try a sample" / "Start my decision" CTAs |
| `FeatureGrid` | — | — | — | 3 cards: Inspect evidence, Visible disagreement, Stress-test scenarios |
| `LandingFooter` | — | — | — | Disclosure accordions (How it works, Privacy) |
| `SampleBriefDialog` | `open: boolean`, `onClose` | — | static sample data | Modal with labeled hypothetical brief, scorecard, arguments |
| `SampleBriefCard` | `data: SampleBrief` | — | props | Renders topic, options, verdict, scorecard totals with disclaimer |

**Preserves:** Warm paper background, serif headline (`Newsreader`), mono labels (`DM Mono`), green accent `#286356`, AA contrast verified in `landing.css` (lines 1–242). "ILLUSTRATIVE SAMPLE BRIEF · HYPOTHETICAL EXAMPLE" label, "not a personalized recommendation" disclaimer.

---

### 1.2 Authentication (Sign In / Sign Up)
**Current:** `src/main.ts` lines 1–100 (auth-view section)

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `AuthView` | — | `mode: "login" \| "signup"`, `loading`, `error` | — | Tab switcher, email/password forms |
| `AuthForm` | `mode`, `onSubmit`, `loading`, `error` | `showPassword` | — | POST /api/auth/login or /api/auth/signup |
| `PasswordToggle` | `visible`, `onToggle` | — | — | Show/hide password button |

**API calls:**
- `POST /api/auth/signup` → `{ user: { id, email } }`
- `POST /api/auth/login` → `{ user: { id, email } }`
- `GET /api/auth/me` → `{ user: { id, email } \| null }`
- `POST /api/auth/logout` → `{ ok: true }`

**Auth flow:** Sets httpOnly session cookie; on login success, fetch `/api/auth/me`, populate sidebar, show workspace.

---

### 1.3 Sidebar & Workspace Shell
**Current:** `src/main.ts` lines 100–200 + `src/style.css` lines 100–300 (sidebar, app-shell)

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `AppShell` | `user`, `theme`, `onThemeToggle` | — | — | 252px sidebar + main content grid |
| `Sidebar` | `user`, `criteria`, `historyCount` | `activeView` | props | Brand, nav items, criteria list, account actions |
| `SidebarNav` | `activeView`, `onNavigate` | — | — | Overview, New decision, History buttons with kbd shortcuts |
| `CriteriaList` | `criteria`, `onEdit` | — | props | Displays saved criteria with colored dots (`.dot-0` to `.dot-3`) |
| `AccountActions` | `user`, `onExport`, `onPasswordChange`, `onDelete` | — | — | Export, Change password, Delete account buttons |

**Preserved patterns:** Left-aligned sidebar with `--mist` background (`#e9f2ed`), 10px mono uppercase labels, green pulse dot for eyebrows, 7px colored dots for criteria (4-color rotation).

---

### 1.4 Workspace Overview
**Current:** `src/main.ts` lines 500–700 + `src/workspace.css` (160 lines)

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `WorkspaceOverview` | `user` | `stats`, `recentDecisions` | GET /api/insights | Hero CTA, stats grid (4 cards), recent decisions, workflow explainer |
| `OverviewStatsGrid` | `stats: { decisions, outcomes, revisitDue, avgConfidence }` | — | props | 4-card grid: total decisions, recorded outcomes, due revisits, avg confidence |
| `RecentDecisionsList` | `decisions: Array<{ id, topic, createdAt }>` | — | props | Clickable decision cards |
| `WorkflowSteps` | — | — | — | Static: Frame → Research → Advocates → Red-team → Scorecard → Judge |

**API:** `GET /api/insights` → `{ decisions: number, outcomes: number, revisit_due: number, monthly: Array<{ month, decisions, outcomes }> }`

---

### 1.5 Decision Form (New Decision)
**Current:** `src/main.ts` lines 200–600 (decision-card section)

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `DecisionForm` | `user`, `criteria`, `criteriaWeights` | `topic`, `options`, `mindChanger`, `context`, `image`, `mode`, `draft`, `quota` | sessionStorage draft | Main card: topic textarea, options, criteria, weights, image upload |
| `DecisionPrompts` | `onSelect` | — | — | Template buttons: career, home, money, work, study, unsure |
| `SetupModeToggle` | `mode: "quick" \| "full"`, `onChange` | — | — | Quick start vs More context toggle |
| `TopicInput` | `value`, `onChange`, `maxLength: 1200` | `charCount` | — | Textarea with char counter, Related decisions panel trigger |
| `RelatedDecisions` | `topic`, `userId` | `matches`, `loading` | POST /api/insights/similar | TF-IDF lexical similarity, 600ms debounce |
| `SemanticSearch` | `topic`, `userId` | `matches`, `loading` | POST /api/insights/semantic | Gemini embedding search (opt-in button) |
| `OptionsInput` | `value`, `onChange`, `onSuggest` | — | — | 2–5 options textarea, "Suggest paths" framing button |
| `FramingSuggestionDialog` | `open`, `topic`, `criteria`, `onUse`, `onCancel` | `suggestions`, `loading`, `error` | POST /api/frame | Modal with AI-suggested paths |
| `CriteriaWeightSelector` | `criteria`, `weights`, `onChange` | — | — | Chip list with weight dropdowns (Lower 1, Normal 2, Highest 3) |
| `VisualAttachment` | `onUpload`, `onRemove` | `file`, `preview` | — | File input (JPG/PNG/WebP ≤5MB), magic-byte validation |
| `QuotaDisplay` | `quota: { remaining, limit, resetAt }` | — | GET /api/quota | "6 analyses/hr, 12 framing/hr, 20 scenarios/hr, 4 learning reviews/day" before hitting limit |
| `PrivacyNotice` | — | — | — | Static: "topic/criteria → Tavily, details → AI, images → Gemini" |

**API calls:**
- `POST /api/insights/similar` → `{ matches: Array<{ id, topic, similarity }> }`
- `POST /api/insights/semantic` → `{ matches, searched: number }`
- `POST /api/frame` → `{ suggestions: string, options: string[] }` (12/hr quota)
- `GET /api/quota` → `{ analyses: { remaining, limit, reset_at }, framing: {...}, scenarios: {...}, learning_reviews: {...} }`

**Preserved patterns:**  
- Paper-on-mist cards (`.decision-card`), serif headings, mono step numbers (`01`, `02`)
- Priority chips with `.dot-0` to `.dot-3` rotation
- 1px dashed border for visual attach (`.visual-attach`)

---

### 1.6 Live Analysis Progress (NDJSON Streaming)
**Current:** `src/main.ts` lines 700–900 + `src/workflow.ts` (63 lines)

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `AnalysisProgressCard` | `stages`, `currentStage`, `onCancel` | `elapsed` | NDJSON stream | Loading orbit animation, stage list with status dots |
| `StageList` | `stages: Array<{ stage, status, label }>` | — | props | 2-column grid, green pulse for running, green solid for complete |
| `StageEvent` | `stage`, `status: "running" \| "complete" \| "failed"` | — | props | Individual stage row with `.stage-dot` |

**API:** `POST /api/debate?stream=true` with `Accept: application/x-ndjson`  
**Events:** `{ type: "stage", stage: "frame" | "image" | "search" | "research" | "research-followup" | "advocate-for" | "advocate-against" | "red-team" | "scorecard" | "judge", status }`  
**Result:** `{ type: "result", data: DebateResult }`  
**Error:** `{ type: "error", detail }`

**Stage labels preserved from `src/workflow.ts`:**
- `frame` → "Decision framing"
- `image` → "Visual analysis"
- `search` → "Web research"
- `research` → "Evidence review"
- `research-followup` → "Additional research"
- `advocate-for` → "Supporting case"
- `advocate-against` → "Opposing case"
- `red-team` → "Critical review"
- `scorecard` → "Criteria evaluation"
- `judge` → "Final synthesis"

**Cancel:** `AbortController` + `reader.cancel()` → attempts backend cancellation (best-effort)

---

### 1.7 Analysis Results (Brief)
**Current:** `src/main.ts` lines 900–1400

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `ResultsBrief` | `result: DebateResult`, `user` | — | POST /api/debate response | Full brief with all sections below |
| `ResultHeader` | `topic`, `createdAt`, `options` | — | props | Serif headline, timestamp, option comparison chips |
| `FramingNote` | `framing?: string` | — | props | If present: AI framing assumptions |
| `MindChangerNote` | `mindChanger?: string` | — | props | If present: user's change trigger |
| `ImageAnalysisNote` | `imageAnalysis?: string`, `imageName?: string` | — | props | Gemini visual analysis, labeled "VISUAL EVIDENCE · GEMINI" |
| `EvidenceNote` | `researchReview?: string` | — | props | Research coordinator's evidence review with provider/model label |
| `ArgumentGrid` | `forCase`, `againstCase` | — | props | 2-column: `.argument-for` (green top border), `.argument-against` (accent top border) |
| `ArgumentCard` | `type: "for" \| "against"`, `content`, `sources` | — | props | Renders formatted text with inline citations `[1]` → `#source-1` |
| `RedTeamCard` | `redTeam` | — | props | Critical review, labeled "RED TEAM REVIEW" |
| `VerdictCard` | `verdict`, `confidence`, `changeTriggers` | — | props | Judge synthesis, confidence (Low/Medium/High), "What would change my mind" list |
| `ScorecardMatrix` | `scorecard`, `criteria`, `options`, `weights` | — | props | Full matrix: option rows × criterion columns, 0–5 fit scale + reasoning + sources |
| `ScorecardCell` | `option`, `criterion`, `score`, `reasoning`, `sources` | — | props | Individual cell with `data-fit="low|medium|high"` color coding |
| `WeightedTotalsTable` | `weightedTotals`, `options`, `weights` | — | props | Deterministic backend calculation from `validation.py` |
| `SourcesLedger` | `sources: Array<{ title, url, content, published_date }>` | — | props | Numbered source list with Tavily attribution |
| `ObservatoryMap` | `paths: Array<{ option, evidence, inference, faultLine }>` | — | props | Visual decision map (from `src/observatory.ts`) with provenance labels |

**Result shape (DebateResult):**
```typescript
{
  id: number, created_at: number, topic: string, criteria: string[], options: string[],
  mind_changer?: string, context?: string, image_name?: string, image_analysis?: string,
  framing?: string, research_review?: string, sources: Array<{ title, url, content, published_date? }>,
  for: string, against: string, red_team: string, verdict: string,
  confidence: "Low" | "Medium" | "High", change_triggers: string[],
  scorecard: Array<{ option, criterion, score: number | null, reasoning, sources: number[] }>,
  weighted_totals: Array<{ option, weighted_score: number | null, scored_criteria, total_criteria }>,
  analysis: { workflow: { research_focus?, followup_criterion?, provider, model, latency_ms, tokens? } }
}
```

**Text rendering:** Preserve `src/renderText.ts` (113 lines) logic:
- `escapeHtml` before all rendering
- `formatText(text, sourceCount)` → markdown-like headings, lists, tables, inline citations `[N]` only if `N <= sourceCount`
- Section labels: "Evidence", "Inference", "Fault line" → `<h4 class="section-label">`
- Inline citations → `<a class="inline-citation" href="#source-N">[N]</a>`

---

### 1.8 Decision Lifecycle (Revisit, Outcome, Scenario)
**Current:** `src/main.ts` lines 1400–1600

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `DecisionLifecycleCard` | `decision`, `user` | — | props | Timeline, revisit date, outcome capture, scenario testing |
| `DecisionTimeline` | `createdAt`, `outcomeUpdatedAt?, revisitAt?` | — | props | List of key dates with mono timestamps |
| `RevisitDatePicker` | `decisionId`, `revisitAt?`, `onUpdate` | `date`, `saving` | PATCH /api/decisions/:id/revisit | Date input + Save/Clear buttons |
| `OutcomeCapture` | `decisionId`, `outcome?`, `onSave` | `choice`, `notes`, `usefulness`, `sourceTrust`, `saving` | PATCH /api/decisions/:id/outcome | Form: choice, notes, usefulness (yes/partly/no), source trust (1–5) |
| `ScenarioTester` | `decisionId`, `criteria`, `baseWeights`, `options`, `scorecard` | `testWeights`, `assumption`, `testResult`, `loading` | POST /api/decisions/:id/scenario | Weight sliders, assumption input, run scenario button |
| `ScenarioResultCard` | `scenario: { weights, assumption, verdict, weighted_totals, created_at }` | — | props | Shows alternate weighted totals with label |

**API calls:**
- `PATCH /api/decisions/:id/revisit` → `{ decision: { revisit_at } }`
- `PATCH /api/decisions/:id/outcome` → `{ decision: { outcome: { choice, notes, usefulness, source_trust, updated_at } } }`
- `POST /api/decisions/:id/scenario` → `{ scenario: { weights, assumption, verdict, weighted_totals, created_at } }` (20/hr quota)

---

### 1.9 Paginated Decision History
**Current:** `src/main.ts` lines 1600–1800

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `HistoryView` | `user` | `decisions`, `total`, `page`, `loading` | GET /api/decisions?limit=20&offset=N | List + pagination |
| `HistoryHeader` | `total`, `outcomesCount` | — | props | Headline with counts |
| `HistoryCard` | `decision: { id, topic, createdAt, options, revisitAt?, outcome? }` | — | props | Clickable card, shows revisit due badge if past, outcome status |
| `HistoryPagination` | `page`, `total`, `pageSize: 20`, `onPageChange` | — | props | Prev/Next buttons |
| `HistoryFilters` | `onFilterChange` | `outcomeFilter: "all" \| "recorded" \| "unrecorded"` | — | Optional: filter by outcome status |

**API:** `GET /api/decisions?limit=20&offset=0` → `{ decisions: Array<DebateResult>, total: number, outcomes_count: number }`

**Preserved:** 20 decisions per page, server-side pagination.

---

### 1.10 Learning Review
**Current:** `src/main.ts` lines 1800–1900

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `LearningReviewCard` | `user` | `review`, `loading` | POST /api/decisions/learning-review | Gemini review of last 30 outcomes |
| `LearningReviewButton` | `onClick`, `disabled`, `quota` | — | props | "Review my outcomes" button (4/day quota) |
| `LearningReviewResult` | `review: string`, `outcomesCount` | — | props | Displays Gemini's learning synthesis with disclaimer |

**API:** `POST /api/decisions/learning-review` → `{ review: string, outcomes_reviewed: number }` (4/day quota)

**Privacy note:** Sends up to 30 saved decisions with outcome notes to Gemini; clearly labeled.

---

### 1.11 Account Management Dialogs
**Current:** `src/main.ts` lines 1900–1980

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `PasswordChangeDialog` | `open`, `onClose`, `onSuccess` | `currentPassword`, `newPassword`, `confirmPassword`, `error`, `saving` | POST /api/auth/password | Min 12 chars, invalidates other sessions |
| `ExportDataButton` | `user`, `onClick` | `loading` | GET /api/me/export | Downloads JSON file |
| `DeleteAccountDialog` | `open`, `onClose`, `onConfirm` | `confirmEmail`, `error`, `deleting` | DELETE /api/me | Requires email confirmation |
| `HowItWorksDialog` | `open`, `onClose` | — | — | Static: 4-step workflow explainer |
| `AccountDialog` | `open`, `onClose` | — | — | Mobile-only: account action menu |

**API calls:**
- `POST /api/auth/password` → `{ user, message: "Password changed. Other sessions signed out." }`
- `GET /api/me/export` → JSON blob download
- `DELETE /api/me` → `{ ok: true }`

---

### 1.12 Mobile Navigation
**Current:** `src/main.ts` + `src/style.css` lines 500–600 (mobile-nav, @media max-width: 650px)

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `MobileNav` | `activeView`, `onNavigate` | — | props | Fixed bottom bar, 5 buttons: Overview, New, History, Criteria, Account |

**Responsive:** Hidden above 650px; replaces sidebar navigation.

---

### 1.13 Dialogs (Modal System)
**Current:** Native `<dialog>` elements in `src/main.ts`

| Component | Props | State | Data Source | Notes |
|-----------|-------|-------|-------------|-------|
| `Modal` | `open`, `onClose`, `title`, `children` | — | — | Base modal wrapper using Radix Dialog or native `<dialog>` |
| `CriteriaEditorDialog` | `open`, `criteria`, `onSave`, `onClose` | `editedCriteria` | — | Textarea, one per line |
| `HelpDialog` | `open`, `onClose` | — | — | Static 4-step workflow |
| `SampleBriefDialog` | (see 1.1) | — | — | — |
| `FramingSuggestionDialog` | (see 1.5) | — | — | — |
| `PasswordChangeDialog` | (see 1.11) | — | — | — |
| `AccountDialog` | (see 1.11) | — | — | — |
| `DeleteAccountDialog` | (see 1.11) | — | — | — |

**Accessible patterns:** `role="dialog"`, `aria-labelledby`, close button with `aria-label="Close"`, focus trap.

---

## 2. Frozen /api Contract (No Breaking Changes)

| Method | Path | Request | Response | Auth | Notes |
|--------|------|---------|----------|------|-------|
| `GET` | `/api/health` | — | `{ status: "ok", providers: { groq, gemini, tavily } }` | No | DB + provider key status |
| `GET` | `/api/version` | — | `{ version: string, min_options: 2, max_options: 5 }` | No | API contract version |
| `POST` | `/api/auth/signup` | `{ email, password }` | `{ user: { id, email } }` | No | 409 if exists, per-IP rate limit |
| `POST` | `/api/auth/login` | `{ email, password }` | `{ user: { id, email } }` | No | 401 if wrong, per-IP rate limit |
| `POST` | `/api/auth/logout` | — | `{ ok: true }` | Yes | Deletes session cookie |
| `GET` | `/api/auth/me` | — | `{ user: { id, email } \| null }` | No | From session cookie |
| `POST` | `/api/frame` | `{ topic, criteria }` | `{ suggestions: string, options: string[] }` | Yes | 12/hr quota |
| `GET` | `/api/quota` | — | `{ analyses: { remaining, limit, reset_at }, framing, scenarios, learning_reviews }` | Yes | Quota check without consuming |
| `POST` | `/api/debate` | `{ topic, criteria, options?, mind_changer?, context?, weights?, image_data?, image_mime?, image_name? }` | `DebateResult` or NDJSON stream if `?stream=true` | Yes | 6/hr quota, 2–5 options, ≤5MB image |
| `GET` | `/api/decisions` | `?limit=20&offset=0` | `{ decisions: DebateResult[], total: number, outcomes_count: number }` | Yes | Paginated, newest first |
| `GET` | `/api/decisions/:id` | — | `{ decision: DebateResult }` | Yes | 404 if not owned |
| `DELETE` | `/api/decisions` | — | `{ deleted: number }` | Yes | Clear all saved decisions |
| `DELETE` | `/api/decisions/:id` | — | `{ ok: true }` | Yes | Delete one decision |
| `PATCH` | `/api/decisions/:id/revisit` | `{ revisit_at: timestamp \| null }` | `{ decision: { revisit_at } }` | Yes | Set or clear revisit date |
| `PATCH` | `/api/decisions/:id/outcome` | `{ choice, notes?, usefulness?, source_trust? }` | `{ decision: { outcome } }` | Yes | Record outcome |
| `POST` | `/api/decisions/:id/scenario` | `{ weights: Record<string, number>, assumption? }` | `{ scenario: { weights, assumption, verdict, weighted_totals, created_at } }` | Yes | 20/hr quota, reuses saved evidence |
| `POST` | `/api/decisions/learning-review` | — | `{ review: string, outcomes_reviewed: number }` | Yes | 4/day quota, last 30 outcomes |
| `GET` | `/api/insights` | — | `{ decisions: number, outcomes: number, revisit_due: number, monthly: Array<{ month, decisions, outcomes }> }` | Yes | Overview stats |
| `POST` | `/api/insights/similar` | `{ topic }` | `{ matches: Array<{ id, topic, similarity }> }` | Yes | TF-IDF lexical retrieval (local) |
| `POST` | `/api/insights/semantic` | `{ topic }` | `{ matches: Array<{ id, topic, similarity }>, searched: number }` | Yes | Gemini embedding search (opt-in) |
| `GET` | `/api/me/export` | — | JSON blob download | Yes | Full account + decisions export |
| `POST` | `/api/auth/password` | `{ current_password, new_password }` | `{ user, message }` | Yes | Min 12 chars, revokes other sessions |
| `DELETE` | `/api/me` | — | `{ ok: true }` | Yes | Permanent account deletion |

**Quota headers on 429:** `Retry-After: seconds`  
**Session:** httpOnly cookie `counterpoint_session`, 7-day TTL  
**CORS:** Vercel `/api/:path*` → Render API (preserved in `vercel.json`)  
**Image validation:** Backend magic-byte check for JPG/PNG/WebP, 5MB decoded limit  
**Citation provenance:** Backend must validate all LLM-produced URLs against actual Tavily results (G.2 feature)

---

## 3. Keep/Delete List for src/*.ts

| File | Action | Reason |
|------|--------|--------|
| `src/main.ts` | **DELETE** after migration | 1,980-line monolith; replaced by React components |
| `src/landing.ts` | **DELETE** after migration | 7,954 bytes; migrate to `<LandingPage>` + `<SampleBriefDialog>` |
| `src/observatory.ts` | **KEEP & PORT** | 1,526 bytes; clean, testable `observatoryMarkup()` → `<ObservatoryMap>` component |
| `src/counter.ts` | **DELETE** | 280-byte Vite starter artifact, unused |
| `src/api.ts` | **KEEP & PORT** | 1,333 bytes; `apiRequest<T>()` + `formatApiError()` → React hooks/utils |
| `src/workflow.ts` | **KEEP & PORT** | 2,036 bytes; `readWorkflowResponse()` + `stageLabels` → `useWorkflowStream()` hook |
| `src/renderText.ts` | **KEEP & PORT** | 3,604 bytes; `escapeHtml()` + `formatText()` → React `<FormattedText>` component |
| `src/style.css` | **DELETE** after extraction | 66,276 bytes; extract CSS custom properties + design tokens → CSS Modules or styled-components |
| `src/landing.css` | **DELETE** after extraction | 5,131 bytes; migrate tokens to React component styles |
| `src/workspace.css` | **DELETE** after extraction | 4,540 bytes; merge into React component styles |
| `src/*.test.ts` (6 files) | **KEEP & MIGRATE** | 13 passing Vitest tests → migrate to React Testing Library + Vitest |

**Preserved test coverage:**
- `api.test.ts` (2 tests): JSON content-type, invalid response
- `landing.test.ts` (2 tests): Landing markup, sample brief disclaimer
- `observatory.test.ts` (2 tests): Empty paths, visual map with ARIA
- `renderText.test.ts` (4 tests): escapeHtml, citation filtering, tables, section labels
- `workflow.test.ts` (3 tests): NDJSON chunk boundaries, error/incomplete, legacy JSON fallback

---

## 4. index.html Entry Change

**Current:** `<script type="module" src="/src/main.ts"></script>`  
**After:** `<script type="module" src="/src/main.tsx"></script>` (React 19 root entry point)

**Preserve:** `<title>`, `<meta>` tags, theme-color meta, Open Graph tags.

---

## 5. CSS Token System (Preserve from src/style.css)

**Extract these verified tokens into React design system:**

```css
:root {
  /* Typography */
  --serif: "Newsreader", Georgia, serif;
  --mono: "DM Mono", monospace;
  font-family: "DM Sans", sans-serif;

  /* Colors — VERIFIED WCAG AA/AAA CONTRAST */
  --ink: #1e3332;        /* Primary text */
  --muted: #5a6e67;      /* Secondary text */
  --line: #dce7e1;       /* Borders */
  --paper: #fff;         /* Cards */
  --green: #286356;      /* Primary accent (AA on paper) */
  --accent: #c97954;     /* Secondary accent */
  --accent-strong: #9e4f2a;
  --mist: #e9f2ed;       /* Sidebar background */
  --deep: #183e3c;
  --evidence-bg: #f3f6f3;
  --inference-bg: #f8f6f0;
  --fault-color: #b36342;

  /* Background */
  background: #f2f7f4;   /* Warm paper base */
}

[data-theme="dark"] {
  color: #e2ece7;
  background: #111b1c;
  --ink: #e2ece7;
  --muted: #95a8a1;
  --line: #29403b;
  --paper: #162425;
  --green: #40927e;
  --accent: #e08b63;
  --accent-strong: #e08b63;
  --mist: #1d3330;
  --deep: #a8dfd1;
  --evidence-bg: #182928;
  --inference-bg: #222520;
  --fault-color: #e2926c;
}
```

**Fonts (self-hosted via Fontsource):**
- `@fontsource/newsreader` (OFL 1.1) — serif headlines
- `@fontsource/dm-mono` (OFL 1.1) — labels, code
- `@fontsource/dm-sans` (OFL 1.1) — body text

**Dot colors (4-color rotation for criteria):**
- `.dot-0` → `#286356` (green)
- `.dot-1` → `#c97954` (accent)
- `.dot-2` → `#527963` (muted green)
- `.dot-3` → `#b38958` (muted accent)

**Key patterns:**
- 252px sidebar with sticky positioning
- 1px solid `var(--line)` borders
- 8px border-radius for cards
- 10px mono uppercase labels with 1.1px letter-spacing
- Green pulse dot: 6px circle with `box-shadow: 0 0 0 3px var(--mist)`
- Serif headlines: 48–64px clamp, -0.6px to -1.2px letter-spacing
- Responsive: sidebar hidden, mobile-nav fixed bottom below 650px

---

## 6. Free/OSS Dependency List (Frontend Only)

| Package | License | Version | Purpose |
|---------|---------|---------|---------|
| `react` | MIT | 19.x | UI library |
| `react-dom` | MIT | 19.x | React DOM renderer |
| `typescript` | Apache-2.0 | ~6.0.2 | Type safety |
| `vite` | MIT | ^8.2.2 | Build tool |
| `vitest` | MIT | ^5.1.2 | Test runner |
| `@testing-library/react` | MIT | latest | Component testing |
| `@radix-ui/react-dialog` | MIT | latest | Accessible modals |
| `@radix-ui/react-tabs` | MIT | latest | Auth tabs |
| `@radix-ui/react-slider` | MIT | latest | Weight sliders (scenario testing) |
| `@fontsource/newsreader` | OFL 1.1 | latest | Self-hosted serif font |
| `@fontsource/dm-mono` | OFL 1.1 | latest | Self-hosted mono font |
| `@fontsource/dm-sans` | OFL 1.1 | latest | Self-hosted sans font |
| `lucide-react` | ISC | latest | Icons (1 stroke width) |
| `clsx` | MIT | latest | Conditional classNames |

**NO paid services, NO mocked AI, NO invented metrics, NO fabricated citations.**

**Optional (design polish pass):**
- `framer-motion` (MIT) — 150-250ms animation with `prefers-reduced-motion` support
- `recharts` (MIT) — Sensitivity/tornado chart for scenario testing (G.3 feature #3)

**NOT adding:**
- Tailwind CSS — conflicts with existing verified token system
- shadcn/ui full suite — only Radix primitives needed
- Local embeddings / WASM models — backend Gemini API only
- OAuth / social login — email/password only per requirements

---

## 7. Build & Test Commands (Preserved)

**Current (all pass):**
```powershell
npm test                              # 13 tests pass (Vitest)
npm run build                         # 2.08s wall, 240ms Vite, 77KB JS + 54KB CSS
python -m unittest discover -s backend -p "test_*.py" -v  # 13 tests pass
```

**After React migration (target):**
```powershell
npm test                              # Migrate 13 existing + add component tests
npm run build && npm run lint         # Preserve <3s build time
npm run typecheck                     # tsc --noEmit
python -m unittest discover -s backend -p "test_*.py" -v  # NO backend changes
```

**NOT verified until code migration completes:**
- Playwright E2E tests (requires running backend + auth flow)
- axe-core accessibility audit (zero critical/serious target)
- Lighthouse accessibility >= 95 score

---

## 8. Explicit "Not Verified" Disclaimer

**The following have NOT been verified as of 2026-12-24 17:55 UTC:**

1. **Authenticated user flows:** All features requiring login (decision creation, history, outcomes) need manual smoke testing with live backend + valid provider keys.
2. **NDJSON streaming with deployed proxy:** Vercel → Render proxy behavior for chunked `application/x-ndjson` responses not tested in production.
3. **Provider rate limits:** Groq/Gemini/Tavily free-tier caps changed during Dec 2026; live Groq Limits page shows current caps but not tested against real usage.
4. **Image magic-byte validation:** Backend `providers.py` validates JPG/PNG/WebP headers, but React client-side preview + 5MB size check not tested with malicious uploads.
5. **Citation provenance guard (G.2 feature):** Backend does NOT yet validate LLM-produced URLs against Tavily results; this is a NEW feature to be built in Step 2.
6. **Gemini model migration:** `backend/providers.py:98` defaults to deprecated `gemini-2.5-flash` (EOL 2026-12-01); must migrate to `gemini-2.0-flash-exp` or `gemini-1.5-pro-002`.
7. **TF-IDF vs embedding quality:** `backend/evaluate_retrieval.py` toy benchmark uses 8 hand-labeled queries; too small to establish real retrieval quality.
8. **Responsive design at 375/768/1280/1920:** Current CSS has mobile breakpoint at 650px, but Playwright visual regression not run.
9. **Dark mode theme persistence:** localStorage `counterpoint-theme` exists but not tested across browser sessions.
10. **React 19 concurrent features:** Server components, suspense boundaries, transitions not yet designed for this codebase.

**Git hygiene issues found:**
- Root `.venv/` not in `.gitignore` (only `backend/.venv/` and `venv/` listed)
- Extra `api/` folder not in GitHub repo (local artifact?)
- Modified files in working tree: `backend/main.py`, `backend/providers.py`, `backend/decision_insights.py`, `src/main.ts`

**MUST do before first commit:**
1. Add `.venv/` to `.gitignore`
2. Check if `api/` should be ignored or tracked
3. Stage only React migration changes, NOT unrelated backend edits

---

## 9. Next Steps (After Approval)

**Step 2 (G.2):** Backend hardening + evaluation harness  
- Migrate `gemini-2.5-flash` → current Gemini model in `backend/providers.py`
- Add citation URL provenance validation (reject URLs not in Tavily results)
- Add `trace_id` per analysis + SQLite trace table (provider, model, latency_ms, tokens)
- Create `backend/evaluate_quality.py` with ≥30 labelled cases (citation fidelity, groundedness, scorecard schema)
- Expose `/api/version` + `/api/health` with anonymized trace summary (no secrets)

**Step 3 (G.3):** React v1 migration with feature parity  
- Set up React 19 + TypeScript + Vite project structure
- Migrate components in dependency order: shared → auth → forms → results → history
- Port 13 existing tests → React Testing Library + Vitest
- Preserve NDJSON streaming, cancel support, sessionStorage draft, pagination
- Verify: `npm run build` <3s, `npm test` all pass, authenticated smoke test

**Step 4 (G.4):** Visual refinement + accessibility  
- Take 2-3 screenshots from vibrant.design + inspora.design for layout references (MIT Inspo MCP)
- Apply Vibrant SKILL.md + frontend-design components (Radix Dialog/Tabs/Slider)
- Animation pass: 150-250ms transitions, `prefers-reduced-motion: reduce` support
- Playwright visual regression at 375/768/1280/1920
- axe-core audit (zero critical/serious), Lighthouse accessibility >= 95

**Step 5 (G.5):** CI expansion + verification report  
- Expand `.github/workflows/ci.yml` to run Playwright + axe-core
- Capture demo GIF/WebM (replace `<!-- TODO: add a demo GIF -->`)
- Document what was NOT verified (auth flows need live creds)
- Update README with React stack, build metrics, actual test results

---

**END OF COMPONENT INVENTORY (G.1)**  
**Status:** Ready for approval before code changes  
**Estimated migration effort:** 3–5 days (G.2 backend hardening) + 7–10 days (G.3 React migration) + 3–5 days (G.4 visual/a11y) = **13–20 days**

