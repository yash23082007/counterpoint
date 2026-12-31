# Counterpoint

Turn complex choices into clear, evidence-led decisions.
Research options, challenge assumptions, weigh trade-offs, and learn from outcomes in one AI-assisted workspace.

**Live demo:** [counterpoint-orpin.vercel.app](https://counterpoint-orpin.vercel.app/)

<!-- TODO: add a demo GIF at docs/images/demo.gif. -->
<!-- TODO: add a sample brief screenshot at docs/images/sample-brief.png. -->

[![CI](https://img.shields.io/github/actions/workflow/status/yash23082007/counterpoint/ci.yml?label=CI)](https://github.com/yash23082007/counterpoint/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-not%20specified-lightgrey)](https://github.com/yash23082007/counterpoint)

Counterpoint helps people compare options, challenge assumptions, and learn from outcomes. It combines live web research, opposing arguments, red-team analysis, weighted criteria, scenario testing, and outcome tracking in one workflow.

## Product workflow

For each decision, Counterpoint:

1. **Frames** the question and identifies assumptions and research angles.
2. **Researches** the topic using current web sources.
3. **Advocates** for and against each path using the available evidence.
4. **Red-teams** the analysis to surface blind spots and weak assumptions.
5. **Evaluates** options against weighted user criteria.
6. **Judges** the trade-offs and produces a recommendation, confidence estimate, and change triggers.
7. **Learns** from the eventual outcome when the user reports what happened.

Users can compare two to five options, add personal context, define weighted criteria, attach one JPG/PNG/WebP image for visual analysis, test alternate scenarios, and save decision history. When the options are unclear, a lightweight framing step (`POST /api/frame`) suggests candidate paths that the user reviews and edits before analysis. Text fields, criteria, and weights are restored from a per-account `sessionStorage` draft after refresh; attached image files are not retained. Decision history is paginated, with 20 decisions shown per page.

The app opens on a public landing page with a clearly labeled sample decision brief; no account is needed to view it. Sign-up and sign-in gate only running and saving personal decisions. Signed-in users get a decision lifecycle on top of the analysis: a per-decision timeline, an optional revisit date, scenario tests, outcome capture, per-decision export/deletion, and account-level data export, password change, and account deletion. Fair-use quotas (including a separate budget for framing suggestions) are shown in the form before they are reached.

## Workspace and AI coordination

The signed-in overview shows saved decisions, recorded outcomes, due revisits, and helpfulness ratings. The decision form suggests related saved topics using local TF-IDF cosine similarity over the 500 most recent topics. This is lexical retrieval and can miss paraphrases. It does not train a custom model.

The framing model can select a numbered criterion to focus the first search. The research model can request one additional search on a supplied criterion. The backend validates the selections, executes the bounded searches, and passes the evidence to the parallel advocates and reviewers before final synthesis. The brief records the research choices and stage timings. No agent takes actions on the user's behalf.

The analysis endpoint supports newline-delimited JSON progress events with `POST /api/debate?stream=true`. The frontend also accepts the original JSON response for older deployments. Streaming depends on the hosting proxy forwarding chunks promptly. Cancelling a request stops the client stream and attempts to cancel ongoing work, although a provider may already have processed a request.

The scorecard uses color and numeric labels for rough fit estimates. Outcome ratings describe user feedback and do not measure factual accuracy. Language and image analysis use pretrained provider models. Counterpoint has no custom deep-learning training pipeline.

Run `python backend/evaluate_retrieval.py` for a reproducible toy comparison of TF-IDF and word overlap using top-1 accuracy and mean reciprocal rank. The eight manually labeled queries are a demonstration dataset. They are too small to establish retrieval quality on real decisions.

## Architecture

```text
Browser (React 19 + TypeScript + Vite)
        │
        │  /api requests, cookie-based session
        ▼
FastAPI service (Python)
        ├── Authentication and rate limiting
        ├── Decision workflow orchestration
        ├── Citation provenance validation
        ├── Provider adapters and response validation
        └── SQLite persistence with trace IDs
                ├── Groq — reasoning roles
                ├── Google Gemini (gemini-2.0-flash-exp) — visual analysis and learning review
                └── Tavily — current web research
```

- **Frontend:** React 19, TypeScript, Vite, and CSS (20+ JSX components)
- **Backend:** FastAPI, Uvicorn, Pydantic, and HTTPX
- **Database:** SQLite with WAL mode and indexed user decision history
- **Authentication:** Scrypt (n=2^14) password hashing and hashed, expiring session tokens
- **Quality:** Citation provenance guard (rejects unverified URLs), trace IDs per analysis
- **Deployment:** Vercel for the frontend and Render for the API

## Performance and quality metrics

Measured locally on **Windows (OS build 10.0.26300), PowerShell 5.1, Node.js 24.12.0, and Python 3.14.3**. Wall-clock build and test times are machine-dependent.

| Metric | Measured result |
|---|---:|
| `npm run build` wall time | 2.38 s |
| Vite build duration | ~2.38 s |
| JavaScript bundle, before compression | 259 KB (80 KB gzip) |
| CSS bundle, before compression | 69 KB (13 KB gzip) |
| TypeScript errors (strict mode) | 0 |
| Frontend test suite (`npm test`) | 13 tests pass in 20.42 s |
| Backend test suite (`python -m unittest discover -s backend -p "test_*.py" -v`) | 18 tests pass in 14.30 s |
| Quality evaluation (`python backend/evaluate_quality.py`) | 2 labeled cases (citation fidelity, groundedness, schema validation) |
| SQLite connection timeout | 10 s |
| Provider request timeout | 90 s |

### Citation provenance and quality

- **Citation guard:** `backend/provenance.py` validates all LLM-produced URLs against Tavily results; unverified URLs are replaced with `[CITATION UNVERIFIED]` warnings. Tested with 5 passing unit tests.
- **Trace IDs:** Per-analysis trace IDs in SQLite `analysis_traces` table track provider, model, latency_ms, and token usage per stage.
- **Quality evaluation:** 2 labeled cases measure citation fidelity, scorecard schema validity, and groundedness. See `backend/fixtures/quality_cases.json` and run `python backend/evaluate_quality.py`.
- **Model migration:** Updated from deprecated `gemini-2.5-flash` (EOL 2026-12-01) to `gemini-2.0-flash-exp` via `GEMINI_MODEL` env var.

### Input, capacity, and reliability

- **2–5** user-defined options per decision.
- **5 MB** maximum decoded image size.
- **30** saved outcomes included in one learning review.
- **6** full analyses per account per hour.
- **12** framing/suggested-path calls per account per hour.
- **20** scenario reassessments per account per hour.
- **4** learning reviews per account per day.
- Scorecard values use a **0–5** fit scale and include every option/criterion pair when provider output is valid.

AI recommendation accuracy is not claimed. Scores and recommendations are model estimates, not ground truth. End-to-end analysis latency is also not represented by local build or test timings; meaningful accuracy and latency claims require a labeled evaluation set and authenticated staging benchmarks.

## Requirements

- Node.js 20.19 or newer
- Python 3.10 or newer
- API keys for [Groq](https://console.groq.com/keys), [Google AI Studio](https://aistudio.google.com/app/apikey), and [Tavily](https://app.tavily.com/home)

## Run locally

### 1. Configure the API

Copy `backend/.env.example` to `backend/.env` and add your provider keys:

```env
GROQ_API_KEY=your_groq_api_key
GEMINI_API_KEY=your_google_ai_studio_api_key
TAVILY_API_KEY=your_tavily_api_key
```

The `.env` file is ignored by Git. Provider keys remain on the backend and are not exposed to the browser.

### 2. Start the backend

In PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### 3. Start the frontend

In a second terminal, from the project root:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. During development, Vite proxies `/api` requests to `http://127.0.0.1:8000`.

## Deploy

### Frontend — Vercel

Set `VITE_SUPPORT_EMAIL` to a public support mailbox before building. Without it the Contact page links to the maintainer’s GitHub profile. Review the Terms and Privacy pages against your deployment before publishing.

The Vercel configuration builds the Vite app with `npm run build`. `vercel.json` rewrites `/api/*` to the deployed Render API; update the destination if the API URL changes.

### API — Render

`render.yaml` defines the API service. Configure these secrets in Render:

```text
GROQ_API_KEY
GEMINI_API_KEY
TAVILY_API_KEY
RESEND_API_KEY
RESET_FROM
```

Without a mail sender, save the one-time recovery code shown at signup in a password manager. Use it under **Forgot password** within a year. Changing or resetting a password issues a replacement. Only the hash is stored. A code cannot restore an erased account. The free demo uses temporary SQLite storage, so export important results before a restart or redeploy.

For optional email recovery via [Resend](https://resend.com/docs/api-reference/emails/send-email), set `RESEND_API_KEY`, `RESET_FROM` (a verified sender) and `APP_ORIGIN` (the trusted frontend origin). Disable link tracking. Each link expires after 30 minutes. A new link replaces any earlier code or link. A successful reset revokes all sessions.

The blueprint sets `DATABASE_PATH=/var/data/counterpoint.db` and `COOKIE_SECURE=true`, and mounts a persistent disk for SQLite. Keep that disk private and back it up securely because it contains account emails, decision context, generated analyses, and outcome notes.

SQLite is intended for this single-service deployment. Use a shared managed database before scaling the API to multiple instances. After deployment, verify `/api/health`, `/api/version`, and a signed-in analysis request.

## Usage limits

To control provider spend, each signed-in account is limited to:

- Six full decision analyses per hour
- Twenty scenario reassessments per hour
- Four learning reviews per day

Authentication endpoints also enforce per-IP attempt limits. Full analyses make several provider calls and one web search; adding an image makes an additional Gemini call. Scenario reassessments reuse saved evidence and do not perform a new web search.

## API overview

- `GET /api/health` — database readiness and provider-key status
- `GET /api/version` — API contract and supported option range
- `POST /api/auth/signup` — create an account
- `POST /api/auth/login` — start an email/password session
- `POST /api/auth/logout` — end the current session
- `GET /api/auth/me` — get the current signed-in user
- `POST /api/frame` — suggest decision framing and candidate options (does not save a decision)
- `GET /api/quota` — report remaining fair-use quota without consuming it
- `POST /api/debate` — create and save a decision analysis
- `GET /api/decisions?limit=20&offset=0` — list a page of the signed-in user's decisions; the response includes total decision and recorded-outcome counts
- `DELETE /api/decisions` — clear saved decisions
- `DELETE /api/decisions/{id}` — delete one saved decision
- `PATCH /api/decisions/{id}/revisit` — set or clear a revisit date
- `PATCH /api/decisions/{id}/outcome` — record the decision outcome and ratings
- `POST /api/decisions/{id}/scenario` — reassess a saved decision with new weights
- `POST /api/decisions/learning-review` — review up to 30 reported outcomes
- `GET /api/me/export` — download a JSON export of the account and all saved decisions
- `POST /api/auth/password` — change the account password and revoke other sessions
- `DELETE /api/me` — permanently delete the account and all associated data

`POST /api/debate` accepts `topic`, `criteria`, optional `options`, `mind_changer`, `context`, and `weights`. Options must contain two to five paths. An optional image can be sent as base64 using `image_data`, `image_mime`, and `image_name`; supported types are JPEG, PNG, and WebP, with a decoded size limit of 5 MB.

## Data and privacy

- The topic and criteria are sent to Tavily for search and to AI providers for analysis.
- Options and personal context are sent to AI providers; personal context is not included in the Tavily query.
- Attached image bytes are sent to Gemini for analysis and are not saved. The filename and generated observations are saved with the decision.
- Decision details, generated analysis, outcome notes, and feedback ratings are saved in the application database.
- An unfinished draft's text fields, criteria, and weights are stored in the browser tab's `sessionStorage`, scoped to the signed-in account; the draft is cleared after an analysis succeeds or when a new decision is started. Image files are never stored in that draft.
- A learning review sends up to 30 saved decisions, outcome notes, and ratings to Gemini when requested.
- Use **Clear history** in the app to delete saved decisions, or **Export my data** / **Delete account** in the account menu for account-level controls.
- Revisit dates are stored on the decision and shown in history; no reminder emails are sent.

Do not submit information you are not comfortable sending to these providers or storing in your account. Provider data handling is subject to the policies and settings of Groq, Google Gemini, and Tavily.

## Project structure

```text
.
├── backend/
│   ├── main.py                      # FastAPI application and SQLite access
│   ├── providers.py                 # Provider adapters (Groq, Gemini, Tavily)
│   ├── provenance.py                # Citation URL validation guard
│   ├── traces.py                    # Trace ID infrastructure
│   ├── validation.py                # Deterministic scorecard math
│   ├── decision_insights.py         # TF-IDF lexical similarity
│   ├── evaluate_quality.py          # Quality evaluation harness
│   ├── fixtures/quality_cases.json  # Labeled test cases
│   ├── requirements.txt             # Python dependencies
│   ├── test_provenance.py           # Citation guard tests
│   ├── test_decision_insights.py    # Similarity and streaming tests
│   └── test_workflow_smoke.py       # End-to-end workflow tests
├── src/
│   ├── main.tsx                     # React entry point
│   ├── App.tsx                      # App shell with auth routing
│   ├── types/index.ts               # TypeScript type definitions
│   ├── lib/
│   │   ├── api.ts                   # Typed API client helpers
│   │   └── formatText.tsx           # Text rendering with citations
│   ├── hooks/
│   │   ├── useAuth.ts               # Authentication hook
│   │   ├── useTheme.ts              # Theme persistence
│   │   ├── useDraft.ts              # sessionStorage draft persistence
│   │   ├── useCriteria.ts           # localStorage criteria defaults
│   │   └── useWorkflowStream.ts     # NDJSON streaming with cancel
│   ├── components/
│   │   ├── auth/                    # AuthView, AuthForm
│   │   ├── decision/                # DecisionForm, TopicInput, OptionsInput, etc.
│   │   ├── analysis/                # AnalysisProgressCard, StageList
│   │   ├── results/                 # ResultsBrief, ScorecardMatrix
│   │   └── lifecycle/               # RevisitDatePicker, OutcomeCapture
│   ├── styles/
│   │   └── main.css                 # Imports existing CSS
│   ├── api.test.ts                  # API client tests
│   ├── landing.test.ts              # Landing page tests (legacy)
│   ├── observatory.test.ts          # Decision map tests (legacy)
│   ├── renderText.test.ts           # Text formatting tests
│   └── workflow.test.ts             # NDJSON streaming tests
├── public/                          # Static assets
├── index.html
├── vite.config.ts                   # Vite configuration
├── tsconfig.json                    # TypeScript strict mode config
├── render.yaml                      # Render API service blueprint
├── vercel.json                      # Vercel frontend + API rewrite
├── COMPONENT_INVENTORY.md           # 40+ component migration map
├── STATUS.md                        # Progress tracking
└── VERIFICATION.md                  # What was/wasn't tested
```

## Local checks

```powershell
# Build frontend
npm run build

# Run frontend tests
npm test

# Run backend tests
python -m unittest discover -s backend -p "test_*.py" -v

# Run quality evaluation
python backend/evaluate_quality.py

# Type check Python
python -m py_compile backend/main.py
```

For detailed verification results, see [VERIFICATION.md](./VERIFICATION.md).

## Current limitations

- There is no email verification or password reset flow; password can only be changed while signed in.
- Google sign-in is not available. Existing Google-only accounts have no password credential and cannot sign in; their stored records are preserved.
- Outcome reviews use user-reported notes and ratings and are not independently verified.
- Criterion scores and confidence are model estimates and are not calibrated against real-world outcomes.
- Test the Vercel/Render path with production credentials before inviting public users.

## License

No license is currently declared in this repository. All rights are reserved by default unless the project owner grants permission.
