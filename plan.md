# Counterpoint: Product Differentiation & Growth Plan

**Prepared:** 20 December 2026  
**Product reviewed:** [Counterpoint live app](https://counterpoint-orpin.vercel.app/) and this repository  
**Purpose:** Turn Counterpoint from a private AI decision workspace into an approachable, distinctive decision product for a broad audience.
**Product constraint:** Keep the service free to use; this plan does not propose subscriptions, a paid tier, or payment gates.

## Executive recommendation

Position Counterpoint as **the place to make a consequential choice with your eyes open**: it helps a person compare real options, inspect evidence and uncertainty, challenge their assumptions, and revisit the choice when circumstances change.

Do not compete as another general-purpose chatbot, “AI debate arena,” or collection of agents. Make the outcome—not the number of models—the product: a clear, personal decision brief with traceable sources, visible disagreement, a sensitivity test, and a way to learn what happened later.

The strongest differentiator already exists in the code: Counterpoint combines user-defined criteria and weights with a multi-role analysis, red-team review, source list, scenario reassessment, and outcome review. The next step is to make that system easier to try, more visibly trustworthy, and useful before and after the recommendation.

## What exists today

### Product foundation

The repository describes a workflow that frames a decision, searches for current sources, develops arguments for and against, red-teams the analysis, scores user criteria, gives a recommendation, and supports scenario reassessment and outcome learning. It supports two to five options, personal context, custom weighted criteria, an optional image, saved history, and downloadable briefs.

The frontend already presents five named stages—Frame, Research, Advocate, Red team, and Judge—and discloses role inputs, outputs, and limits. It includes a dark/light theme, starter templates, responsive navigation, reduced-motion handling, source links, and explicit notes that estimates are not measurements. This is a more credible starting point than a blank “AI agent” interface.

### First-impression issue

The app already supports both sign-in and account creation. The live URL currently opens at those controls, before a visitor sees a public product explanation, sample decision, or guest preview. A prospective user must trust the product before seeing the decision workflow. Keep the existing account flows; add a public, read-only sample so people can understand the value before signup. Users can continue to create an account or sign in to run and save their own decisions.

### Free SaaS commitment

Treat “free to use” as a product requirement throughout this roadmap. Do not introduce subscriptions, premium-only features, checkout, or a paywall as a default growth tactic. Protect the service from provider-cost spikes with transparent fair-use limits, efficient models, bounded workflows, and abuse controls—not surprise charges. If the owner later changes this constraint, revisit it explicitly rather than quietly designing paid conversion into onboarding.

### Important positioning distinction

The current UI and README describe a **preset, role-based model workflow**; the UI explicitly says those calls do not plan tasks, operate tools, or take actions. Do not market the current implementation as autonomous agents. If the product grows into agentic orchestration, make the planning, tool permissions, human checkpoints, and failure states real and visible first.

## Market and competitor scan

This is a product-pattern scan, not a claim about market share or a comprehensive ranking. Competitors below solve neighboring problems; not all are direct substitutes for personal decision support.

| Product | Primary strength / observed pattern | What Counterpoint can learn | Differentiation opportunity |
|---|---|---|---|
| [Kialo Edu](https://www.kialo-edu.com/features) | Structured pro/con argument trees, tree or sunburst views, and guided voting. | Make argument relationships scannable; let people inspect a claim without reading a wall of text. | Connect arguments to a personal choice, evidence quality, weighted trade-offs, and what later happened. |
| [Polis](https://pol.is/home2) | Large-scale participation, opinion-group analysis, and visible areas of consensus and disagreement. | Treat disagreement patterns as useful information; synthesize without pretending everyone agrees. | Start with an individual’s real decision; add small-group collaboration later, not a public-voting clone. |
| [Loomio](https://next.loomio.com/) | Group proposals, structured voting, asynchronous discussion, and a searchable record of decisions and reasons. | Keep decision context, participation, result, and rationale together. | Combine collaborative input with evidence review and an explicit analysis of how priorities change the choice. |
| [Elicit Research Agent](https://elicit.com/solutions/research-agent) | Research workflow that shows planning/search/review and connects claims to supporting material. | Expose the research process and make citations useful for verification. | Broader everyday decisions, non-academic sources, personal criteria, competing cases, and scenario testing. |
| [Consensus](https://docs.consensus.app/get-started/how-search-works) | Searches scholarly literature before synthesis and provides citations and evidence views. | Ground claims in retrieved sources; distinguish search and synthesis. | Not limited to research questions: help users compare actions, include personal constraints, and decide under uncertainty. |
| [DEBATED](https://getdebated.com/HowItWorks) | Debate practice, AI opponents/judges, formats, peer competition, and coaching. | Interactive practice, replay, and feedback can make reasoning engaging. | Optimize for a useful real-world decision—not winning a debate or scoring rhetorical performance. |

### Strategic conclusion

The competitive opening is the intersection of:

1. **Everyday decision framing** (not just research or formal debate).
2. **Inspectable evidence** (not opaque, unsupported AI confidence).
3. **Personal trade-offs** (not generic “best option” advice).
4. **Counterfactuals and change triggers** (not a one-time verdict).
5. **Learning from outcomes** (not a disposable chat response).

That intersection should be the product story and the interface structure.

## Target audience and product scope

### Lead with an accessible individual use case

Start with people making a personal or professional choice that has meaningful trade-offs but does not require an enterprise procurement process:

- Career: accept an offer, stay, change role, or retrain.
- Money and purchases: buy now, wait, repair, or choose between plans.
- Education: compare programs, courses, or learning paths.
- Home and lifestyle: move, commute, travel, or balance time and cost.
- Work and projects: choose priorities, tools, or a launch path.

These are entry points, not assumptions that every user wants AI to decide for them. The product should help users reason; the person remains responsible for the choice.

### Add other audiences only after the individual loop works

- **Students and educators:** structured argument maps, practice, classroom-safe sharing, and coach/teacher controls.
- **Founders and teams:** private collaborative decisions, asynchronous input, a decision log, and exports.
- **Civic/community organizers:** broad participation and synthesis, with strong moderation, consent, and transparency.

Do not launch all three as separate products at once. They introduce different privacy, collaboration, moderation, and workflow requirements.

## Product principles

1. **Show value before requesting commitment.** A sample decision should be viewable without an account. Running and saving a user's private decision can continue to require signup/sign-in.
2. **The user sets the values.** Ask what matters, permit “wait / do nothing,” and explain how changing priorities changes the outcome.
3. **Evidence is inspectable.** Separate sourced claims, assumptions, estimates, and user-provided facts. Link important claims to specific sources where the system can support that mapping.
4. **Disagreement is a feature.** Present unresolved trade-offs and minority/contrary evidence instead of smoothing everything into false consensus.
5. **No fake certainty or progress.** Label estimates, show missing evidence, and make processing stages reflect actual work.
6. **Agents suggest; people approve.** No consequential external action, purchase, message, or public sharing without an explicit user action.
7. **Privacy is product UX.** Say what is sent to which providers, make sharing opt-in, and make deletion/export understandable.
8. **Accessible by default.** Mobile-first layouts, plain language, keyboard support, readable type, screen-reader semantics, and reduced-motion behavior are core requirements.

## Recommended experience

### 1. Public entry point

Build a simple public landing experience ahead of account access:

- A concise headline: “Make the hard choice with the trade-offs in view.”
- One short explanation of what Counterpoint does and does not do.
- A visually rich, **clearly labeled sample decision** with sources, both sides, a red-team concern, criteria, and a scenario change.
- A primary “Try a sample” action and a secondary “Start my decision” action.
- A short privacy explanation and an “How the analysis works” disclosure.
- A clear sign-in route for returning users.

The sample should be fixed demo data, not a fabricated live analysis. Label it as a sample, show that sources are examples, and do not imply that the demo’s recommendation applies to the visitor.

### 2. Two-level decision setup

The existing form collects useful context but can feel like a long questionnaire. Offer two modes:

- **Quick start:** decision question, optional options, and a small set of suggested priorities.
- **More context:** custom criteria/weights, constraints, “what would change my mind?”, and optional image.

Use progressive disclosure rather than removing the advanced controls. Show one realistic example in the form. Make “I’m not sure what the options are” a valid start that asks the framing role to suggest paths, with the user approving/editing them before analysis.

Templates should expand beyond career, moving, and purchases, but remain curated and specific. Template categories can include work, study, money, home, health-adjacent lifestyle choices, relationships, and projects. For sensitive areas, clarify that Counterpoint is not professional medical, legal, or financial advice and avoid risky recommendation claims.

### 3. Decision brief as the core artifact

Make the output a navigable decision brief, not a long AI transcript:

1. **The choice:** question, options, constraints, and date.
2. **What matters to you:** criteria and weights, editable after the run.
3. **What the evidence says:** source cards, dates, source quality/caveats, and claim-level links when available.
4. **Strongest case for each path:** concise arguments with evidence/assumption labels.
5. **What could break the analysis:** red-team risks, missing information, and unresolved disagreements.
6. **Trade-off view:** criteria comparison with coverage and uncertainty—not just a single score.
7. **Recommendation, if useful:** conditional rationale, confidence explanation, and what would change it.
8. **Next step:** a user-chosen action, a revisit date, or save/share/export.

Keep the existing detailed agent trace as an optional “How this was built” view. The default should be concise and understandable; power users can inspect each role’s inputs and contribution.

### 4. Distinctive visual system: “The Decision Observatory”

Retain Counterpoint’s warm editorial identity—paper-like surfaces, restrained greens and terracotta, confident typography—but make the data visualization recognizable and purposeful rather than adding generic neon gradients, robot avatars, or a chat panel.

**Signature interaction:** a decision map where the user’s question is the center, options are paths, criteria are lenses, and evidence/arguments attach to the path they inform. On small screens, render it as a vertical sequence of connected cards rather than a tiny, unscrollable graph.

Use animation to explain state:

- **Opening:** a short, one-time path-drawing animation introduces the options.
- **Analysis:** the actual five stages light up as they start/finish; show honest stage labels and a cancel/leave affordance if possible.
- **Evidence:** citations reveal a compact source preview on focus/tap, never a hover-only interaction.
- **Scenario testing:** moving a priority slider transitions the weighted comparison and makes changed ranks visibly understandable.
- **Outcome loop:** a saved outcome adds a dated marker to the decision timeline.

Keep movement short, purposeful, and skippable. Respect `prefers-reduced-motion`, avoid animation that implies false model confidence or fake elapsed-time progress, and test contrast/keyboard focus in both themes. Existing CSS already includes a loading orbit/progress animation and a reduced-motion rule; evolve these rather than layering on animation indiscriminately.

## Multi-agent / multi-model direction

### Current-state honesty

The app already has a five-role workflow and multiple provider integrations, but role-based calls in a preset sequence are not necessarily autonomous agents. Preserve the current transparent behavior and naming until orchestration actually supports the advertised capabilities.

### Proposed bounded workflow

When there is a concrete product need and an evaluation harness, evolve toward a planner that selects a bounded workflow from explicit tools:

1. **Framer:** clarify the decision, identify missing options/constraints, and ask a short follow-up only when it materially changes the analysis.
2. **Researcher:** search relevant sources, deduplicate, assess dates and relevance, and return source-backed claims with provenance.
3. **Option analysts:** develop the strongest fair case for each user-approved option using the same evidence set and the user’s criteria.
4. **Red team:** independently identify missing alternatives, assumptions, evidence gaps, and reasons the leading option could fail.
5. **Evaluator:** score each option against each user-defined criterion, with rationale and “not enough evidence” available instead of forced numbers.
6. **Synthesizer:** present conditional conclusions, disagreements, uncertainty, source coverage, and revisit triggers.
7. **User checkpoint:** let the user correct facts, change weights, and approve any proposed follow-up before it runs.

Use a coordinator/state machine rather than unconstrained agent loops. Give each role a narrow schema and limited tool permissions. Add maximum steps, time/cost budgets, cancellation, retries with explicit error states, and a deterministic fallback that preserves partial results without pretending the full workflow succeeded.

### Multi-model policy

Do not call more providers merely to claim “multi-model.” Choose providers by task, latency, quality, privacy terms, and cost. Keep provider adapters behind the existing backend boundary; never send provider secrets to the browser. Add model diversity only where blind evaluation shows a measurable quality gain. Show model/provider attribution only when useful and permitted.

### Trust and quality gates

- Associate claims with source IDs and retrieved passages where available; do not imply that a source supports a claim if no mapping was produced.
- Identify unsupported statements, stale sources, conflicting evidence, and gaps.
- Distinguish source reliability from how well a source applies to this user.
- Calibrate confidence against a labeled evaluation set before using it as a product promise.
- Evaluate task categories separately; high-stakes areas require stricter disclaimers and potentially exclusion from recommendation features.
- Keep an audit-friendly trace of inputs, tool calls, errors, and outputs with appropriate data minimization and retention.
- Let users report “wrong / outdated / irrelevant source” and inspect those reports before changing ranking logic.

## Prioritized roadmap

The sequence below is dependency-led, not a staffing commitment. Establish baseline measures before setting numerical growth targets.

### P0 — Make the product understandable and tryable

**Goal:** A first-time visitor can understand the value and see it before creating an account.

- Replace the deployed sign-in-first experience with a public product entry point and clear sign-in link.
- Add one polished, read-only sample decision brief, explicitly labeled as sample content.
- Explain the workflow in plain language and state what AI does not do.
- Make the current privacy/provider disclosure easy to find before submission.
- Add accessible navigation and a direct route back to sign-in and the workspace.
- Preserve the existing signup/sign-in flow for running and saving a user's own decisions; make the public sample available without account creation.
- Keep core use free. Consider unauthenticated live analyses only after abuse controls, cost limits, and privacy handling are defined; a sample-only preview is the safer first step.

**Exit checks:** The landing/sample works on mobile and desktop; visitors can access the sample without account creation; signup/sign-in still works for personal decisions; a sample cannot be mistaken for personalized advice; the primary actions are keyboard and screen-reader accessible.

### P1 — Reduce setup friction and improve the first analysis

**Goal:** A new user reaches a useful result without understanding “agents.”

- Add Quick start and More context modes to the decision form.
- Add examples and well-targeted templates, including “help me find the options.”
- Include “wait / do nothing” as a prompted option when appropriate.
- Add a compact, friendly setup preview: selected options, criteria, and what will be sent to providers.
- Make loading stages correspond to real backend progress; handle long-running jobs, cancellation, and retry messaging explicitly where the architecture allows.
- Reorganize results into a short decision brief with progressive disclosure for the detailed role trace.

**Exit checks:** First-time testing shows users can formulate a decision and understand the output without onboarding assistance. Record where they abandon and what they misunderstood before expanding features.

### P2 — Own evidence quality and decision transparency

**Goal:** Users can tell which parts are evidence, interpretation, assumptions, and estimates.

- Build a source ledger with publication date, publisher/domain, retrieval date, relevance caveat, and duplicate handling.
- Link important claims to specific source passages where available; otherwise label claims as unlinked/inference.
- Present conflicting and missing evidence explicitly.
- Show score coverage and uncertainty in the comparison; allow “insufficient evidence” rather than forcing every cell to a number.
- Explain why a score changed when a priority weight changes.
- Add targeted evaluations for retrieval relevance, citation support, option balance, factuality, and recommendation stability across weights.
- Review prompts and provider outputs for hallucinations, unsafe advice, and failure-shaped-as-success.

**Exit checks:** On a held-out evaluation set, citation links resolve and support the claims they accompany at an agreed quality threshold; missing/failed evidence is visible; scorecards do not conceal missing estimates.

### P3 — Ship the signature interaction and accessibility polish

**Goal:** Counterpoint looks and feels memorable because its visualizations clarify reasoning.

- Prototype the Decision Observatory map; test it against a simpler connected-card version on phones.
- Add a clear visual distinction for evidence, inference, user input, disagreement, and uncertainty.
- Animate stage transitions and scenario changes only when actual state changes.
- Add polished empty, loading, error, partial-result, and success states.
- Ensure responsive tables/cards, touch targets, type size, keyboard navigation, focus order, semantic headings, and reduced-motion support.
- Validate light and dark themes for contrast and legibility; do not rely on color alone to communicate pro/con or confidence.

**Exit checks:** Core flows work at narrow mobile widths and with keyboard/screen reader; reduced-motion mode remains fully understandable; motion is not required to understand a result.

### P4 — Turn one-off recommendations into a decision lifecycle

**Goal:** Help users act thoughtfully and learn from what happens.

- Add a decision timeline: created, revised assumptions, scenario tests, outcome, and follow-up.
- Allow the user to set an optional revisit date and reminders; reminders are off until explicitly enabled.
- Turn “what would change my mind?” into editable triggers the user can monitor manually at first.
- Let users revisit a decision with fresh research, clearly compare old/new sources and assumptions, and choose whether to rerun analysis.
- Improve outcome capture with minimal structured fields and optional notes; explain that reported outcomes are self-reported.
- Add export and deletion controls for an individual decision.

**Exit checks:** A user can revisit a saved brief, distinguish original from updated evidence, disable reminders, and delete/export their decision.

### P5 — Add collaboration only after trust and individual retention

**Goal:** Make a private decision stronger with input from other people, without turning it into an outrage-driven public debate.

- Start with invite-only, read-only sharing and explicit selection of what context to share.
- Then add collaborator comments or criterion suggestions, with attribution and the option to keep personal weights private.
- Provide side-by-side individual perspectives before any group synthesis; do not equate majority vote with truth.
- Add moderation, reporting, access controls, and deletion before any public topics or community feed.
- Consider educator/classroom workflows or team decision spaces as separate pilots with distinct privacy defaults.

**Exit checks:** Sharing is private by default, revocable, permissioned, and clearly previews the data that will be exposed. A group synthesis preserves minority views.

### P6 — Public readiness and sustainable operations

**Goal:** Make a free public service safe, reliable, and operationally sustainable.

- Close account-lifecycle gaps noted in the README: password reset, email verification as appropriate, account deletion, and data export.
- Review privacy notice, provider retention policies, cookie/session behavior, and incident-response procedures.
- Keep usage free and explain fair-use quotas before users hit them; do not add a paywall or paid-only workflow in this plan.
- Measure inference cost per completed brief; route tasks to efficient providers/models, cap expensive work, and cache only where privacy and freshness requirements allow.
- Track provider cost, latency, errors, and rate-limit events by workflow stage; alert on provider failures and spend anomalies.
- Validate the deployed Vercel/Render flow under realistic load before expanding access.
- Use a managed shared database before scaling beyond the documented single-service SQLite deployment.
- Establish abuse controls before public guest analysis, sharing, or user-generated topics.

## Visual and interaction design checklist

- Preserve the warm, editorial, calm feel; avoid the standard AI-chat template.
- Use a distinctive visual grammar: **paths** for options, **lenses** for criteria, **evidence cards** for sources, and **fault lines** for disagreement/uncertainty.
- Prefer diagrams that answer a question (“what changes the recommendation?”) over decorative dashboards.
- Use a persistent, legible “Your decision / Your priorities / Evidence / What could change” navigation for long briefs.
- Give sources readable titles, publisher/date, and direct links; do not hide provenance in tiny gray text.
- Use plain-language labels and define terms like “confidence” or “red team.”
- Keep animation subtle and functional; avoid perpetual background motion.
- Maintain responsive layouts, visible focus, semantic status announcements, and reduced-motion alternatives.
- Test both themes and do not communicate meaning by hue alone.

## Success measures

Collect a privacy-conscious baseline first, then set targets from observed behavior. Do not optimize for raw AI-call count or time spent.

### Acquisition and activation

- Landing-to-sample open rate.
- Sample-to-start-decision conversion.
- Signup completion and sign-in success/error rates.
- New user completion rate for the first decision.
- Time and number of fields from start to a valid decision question.
- Abandonment points by form step and device class.

### Usefulness and trust

- Source open/click rate and user feedback on source relevance.
- Percentage of analyses with useful, traceable evidence.
- User understanding of the difference between fact, estimate, and recommendation.
- “Did this help?” and “Was the recommendation understandable?” responses.
- Evaluation-set results for citation support, retrieval quality, balanced options, and missing-evidence handling.
- Partial failure rate, provider error rate, response latency, and cost per completed brief.

### Retention and learning

- Saved decisions revisited.
- Scenario tests per decision and whether the user understands the sensitivity result.
- Optional revisit/reminder engagement and opt-out rate.
- Outcome recording and user-reported helpfulness over time.
- Repeat use across different decision categories.

### Guardrails

- Account/data deletion completion and privacy-related support volume.
- Unsafe or materially misleading output reports and resolution time.
- Access-control/sharing incidents.
- Rate-limit abuse and unexpected provider spend.
- Accessibility issues found in keyboard, screen-reader, mobile, and reduced-motion testing.

## Key risks and mitigations

| Risk | Mitigation |
|---|---|
| Visitors see only a login wall and leave | Public landing and clearly labeled sample before asking for an account. |
| “Multi-agent” becomes branding without real capability | Describe the present workflow honestly; gate future claims on implemented orchestration and evaluations. |
| More agents increase cost, latency, and contradictory output | Use narrow roles, a bounded coordinator, per-stage budgets, and measured quality gains before adding calls. |
| Scoring creates false precision | Show evidence coverage and uncertainty, allow missing estimates, and explain weight sensitivity. |
| Search snippets are treated as verified facts | Preserve source provenance, connect claims to supporting passages when possible, and show retrieval limitations. |
| Recommendations are misused for high-stakes decisions | Define category boundaries, avoid professional-advice claims, use stronger safeguards, and require human judgment. |
| Public collaboration creates harassment or privacy exposure | Keep sharing private/invite-only first; build consent, permissions, moderation, and revocation before public feeds. |
| Personal context is unexpectedly sent to providers | Preview data flow, minimize submitted context, keep keys server-side, and make privacy choices explicit. |
| Animation harms usability or accessibility | Animate only state changes, support reduced motion, and test on low-end mobile devices. |
| Free use creates unsustainable provider cost | Keep the sample public; use transparent fair-use limits, efficient model routing, bounded analysis, and measured cost controls before widening live access. |

## Suggested first release scope

For the next meaningful public release, prioritize:

1. Public landing page and a polished sample decision.
2. Keep signup/sign-in for personal decisions; make clear that the service is free and the public sample needs no account.
3. Quick-start form mode with a few relevant templates.
4. A concise decision brief with optional role-by-role details.
5. Stronger source and uncertainty presentation.
6. Mobile/accessibility polish and real workflow-stage feedback.
7. Baseline product, quality, latency, and cost measurement.

Defer public community, social leaderboards, autonomous external actions, automatic background monitoring, and broad multi-agent loops. They are not required to make Counterpoint distinctive and would add significant trust, safety, moderation, and cost obligations.

## Source notes

Competitor descriptions were reviewed on **20 December 2026**, primarily using the linked product or documentation pages. Product features and positioning change; verify them again before publishing a formal competitive comparison. The live-app observation is limited to the public entry screen available without signing in. The product inventory is based on this repository’s README and frontend implementation, not a full authenticated production walkthrough.
