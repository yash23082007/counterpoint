# Counterpoint threat model

**Scope** — The browser sends decisions through Vercel to FastAPI on Render. FastAPI stores account and decision records in SQLite, sends topics and criteria to Tavily, and sends analysis inputs to Groq and Gemini. Web snippets, uploads and model output remain untrusted.

| Asset | Who can touch it | Failure impact | Where security must live |
| --- | --- | --- | --- |
| Credentials and sessions | Public login clients, signed-in browsers and sites attempting forged requests | Account takeover, unwanted changes or deletion | FastAPI uses scrypt, rate limits, fresh session IDs, expiring HttpOnly SameSite=Strict cookies and CSRF checks. Configure trusted proxy CIDRs narrowly. |
| Groq, Gemini and Tavily keys | API process and deployment operators | Unauthorised spending and provider abuse | Load keys from the environment. Scan Git history and keep keys out of errors and CI. Set provider spend caps and rotate exposed keys. |
| Tavily search | Users supply queries and Tavily returns links | Private data in queries or internal access if arbitrary fetching is introduced | The server posts to a fixed Tavily endpoint and does not fetch result URLs. Keep private context out of queries. Reassess egress before adding a URL fetcher. |
| Web evidence and model output | Page publishers, users and model providers | Prompt injection, misleading advice or script execution | Treat evidence as data. Restrict tools to the server registry, validate citations and render model text with React. Source matching cannot establish truth. |
| Images and documents | Signed-in uploaders | Resource exhaustion or hidden instructions | Check size, type and image signatures before Gemini. Treat extracted text as untrusted. Add decoded-pixel limits before local image processing. |
| SQLite file, WAL and backups | API process, host operators and restore jobs | Cross-account disclosure or loss of private decisions | Bind SQL parameters and scope queries by user ID. Restrict volume and backup access. Verify restore permissions. |
| CI and source code | Contributors, fork PRs and action publishers | Build tampering or secret disclosure | Pin actions to commit hashes, use read-only tokens and withhold app secrets. Run Gitleaks, pip-audit and Semgrep. Require review and passing checks on main as a follow-up. |

## This week’s control — session-bound CSRF tokens

FastAPI returns `X-CSRF-Token` at login, signup and session refresh with `Cache-Control: no-store`. The browser keeps the token in memory and sends it on same-origin API writes. Authenticated mutations, including uploads, analysis and logout, reject missing or mismatched tokens with HTTP 403. A new session invalidates the old token for that session. Same-origin script execution remains outside this protection.

**Evidence** — `backend/test_workflow_smoke.py` covers missing, incorrect and cross-session tokens, valid writes and logout. `src/lib/security.test.tsx` checks token handling and safe rendering of untrusted text.
