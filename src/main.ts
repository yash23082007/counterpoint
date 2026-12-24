import "./style.css";
import "./landing.css";
import "./workspace.css";
import { apiRequest } from "./api";
import { escapeHtml, formatText } from "./renderText";
import { landingMarkup, sampleBriefMarkup, sampleBriefData } from "./landing";
import { observatoryMarkup, type ObservatoryPath } from "./observatory";
import { readWorkflowResponse, stageLabels, type StageEvent } from "./workflow";

type DebateResult = {
  id?: number;
  created_at?: number;
  topic: string;
  criteria: string[];
  options?: string[];
  comparison_options?: string[];
  mind_changer?: string;
  context?: string;
  weights?: Record<string, number>;
  analysis?: Record<string, unknown>;
  red_team?: string;
  outcome?: { choice: string; notes?: string; usefulness?: string; source_trust?: number | null; updated_at?: number };
  revisit_at?: number | null;
  image_analysis?: string;
  image_name?: string;
  framing?: string;
  research_review?: string;
  confidence?: "Low" | "Medium" | "High" | string;
  scorecard?: { option?: string; criterion: string; score: number | null; reasoning: string; sources?: number[] }[];
  change_triggers?: string[];
  scenarios?: {
    weights: Record<string, number>;
    assumption?: string;
    verdict: string;
    weighted_totals?: {
      option: string;
      weighted_score: number | null;
      scored_criteria: number;
      total_criteria: number;
    }[];
    created_at: number;
  }[];
  weighted_totals?: {
    option: string;
    weighted_score: number | null;
    scored_criteria: number;
    total_criteria: number;
  }[];
  for: string;
  against: string;
  verdict: string;
  sources?: { title: string; url: string; content: string; published_date?: string | null }[];
};

type TargetedReview = { role: "critic" | "judge"; focus: string; content: string; created_at: number };

const app = document.querySelector<HTMLDivElement>("#app")!;
const starterCriteria = [
  "Financial impact",
  "Career growth",
  "Lifestyle fit",
  "Risk and uncertainty",
];
let criteria = [...starterCriteria];
let criteriaWeights: Record<string, number> = Object.fromEntries(starterCriteria.map((item) => [item, 2]));
let history: DebateResult[] = [];
let historyTotal = 0;
let historyOutcomes = 0;
let historyPage = 0;
const HISTORY_PAGE_SIZE = 20;
let activeUserId: number | null = null;
let activeAnalysisController: AbortController | null = null;
app.innerHTML = `
  ${landingMarkup()}
  <section class="auth-view hidden" id="auth-view">
    <div class="auth-panel">
      <button type="button" class="theme-toggle auth-theme-toggle" aria-label="Switch to light theme" title="Switch to light theme">☼ Light</button>
      <div class="brand auth-brand"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4.5 7.5h13m0 0-3-3m3 3-3 3M19.5 16.5h-13m0 0 3-3m-3 3 3 3"/></svg></span><span>Counterpoint</span></div>
      <div class="eyebrow"><span class="pulse"></span> YOUR DECISION WORKSPACE</div>
      <h1 id="auth-title">Welcome back.</h1>
      <p class="auth-intro" id="auth-intro">Sign in to continue to your saved decisions.</p>
      <div class="auth-tabs" role="tablist" aria-label="Account access">
        <button type="button" role="tab" data-auth-mode="login" aria-selected="true">Sign in</button>
        <button type="button" role="tab" data-auth-mode="signup" aria-selected="false">Create account</button>
      </div>
      <form id="auth-form">
        <label for="auth-email">Email address</label>
        <input id="auth-email" name="email" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com">
        <label for="auth-password">Password</label>
        <div class="auth-input-wrap"><input id="auth-password" name="password" type="password" autocomplete="current-password" required minlength="1" maxlength="128" placeholder="Your password"><button type="button" id="toggle-password" class="password-toggle" aria-label="Show password">Show</button></div>
        <div id="confirm-password-field" class="auth-conditional" hidden><label for="auth-confirm-password">Confirm password</label><div class="auth-input-wrap"><input id="auth-confirm-password" name="confirm-password" type="password" autocomplete="new-password" maxlength="128" placeholder="Enter your password again"></div></div>
        <div class="auth-error" id="auth-error" role="alert"></div>
        <button class="start-button auth-submit" type="submit"><span class="button-copy" id="auth-submit-label">Sign in</span><span class="button-arrow">→</span></button>
      </form>
      <p class="auth-security">Your decisions stay in your private workspace. Passwords are securely hashed.</p>
    </div>
  </section>
  <div class="app-shell hidden">
    <aside class="sidebar">
      <a class="brand" href="#" aria-label="Counterpoint home"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4.5 7.5h13m0 0-3-3m3 3-3 3M19.5 16.5h-13m0 0 3-3m-3 3 3 3"/></svg></span><span>Counterpoint</span></a>
      <div class="side-label">Workspace</div>
      <button class="nav-item" id="show-overview"><span>▦</span> Overview</button>
      <button class="nav-item active" id="new-decision"><span>✳</span> New decision <kbd>⌘ N</kbd></button>
      <button class="nav-item" id="show-history"><span>◷</span> Decision history <span class="history-count"></span></button>
      <div class="side-label criteria-label">Your criteria <button id="edit-criteria" class="tiny-button" aria-label="Edit criteria">Edit</button></div>
      <div class="criteria-list"></div>
      <div class="side-label">Account</div>
      <div class="account-actions">
        <button class="nav-item" id="export-data"><span>⇩</span> Export my data</button>
        <button class="nav-item" id="change-password"><span>⚿</span> Change password</button>
        <button class="nav-item account-danger" id="delete-account"><span>✕</span> Delete account</button>
      </div>
    </aside>
    <main class="main-content">
      <nav class="mobile-nav" aria-label="Workspace navigation"><button type="button" data-mobile-action="overview"><span aria-hidden="true">▦</span><b>Overview</b></button><button type="button" data-mobile-action="new" aria-current="page"><span aria-hidden="true">✳</span><b>New</b></button><button type="button" data-mobile-action="history"><span aria-hidden="true">◷</span><b>History</b></button><button type="button" data-mobile-action="criteria"><span aria-hidden="true">☷</span><b>Criteria</b></button><button type="button" data-mobile-action="account"><span aria-hidden="true">◉</span><b>Account</b></button></nav>
      <header class="topbar"><div class="breadcrumb">Decisions <span>/</span> <b>New decision</b></div><div class="top-actions"><span id="user-email" class="user-email"></span><button class="text-btn" id="logout">Sign out</button><button class="text-btn" id="how-it-works">How it works <span>↗</span></button><button type="button" class="theme-toggle" aria-label="Switch to light theme" title="Switch to light theme">☼ Light</button></div></header>
      <section class="workspace-overview hidden" id="workspace-overview"></section>
      <section class="intro"><div class="eyebrow"><span class="pulse"></span> EVIDENCE-LED DECISIONS</div><h1>Think it through.<br><em>Then decide.</em></h1><p>Put a real decision on trial. The team compares each path against your criteria<br class="desktop-only"> before a judge weighs the trade-offs.</p></section>
      <section class="decision-card" id="decision-card">
        <div class="card-heading"><div><span class="step-number">01</span><h2>What are you deciding?</h2></div></div>
        <div class="decision-prompts"><span>START WITH A COMMON CHOICE</span><div><button type="button" data-template="career">A career move</button><button type="button" data-template="home">Where to live</button><button type="button" data-template="money">Buy or wait</button><button type="button" data-template="work">Work priority</button><button type="button" data-template="study">Study path</button><button type="button" data-template="unsure">Not sure yet</button></div></div>
        <div class="setup-mode"><span>SETUP MODE</span><div><button type="button" data-mode="quick" class="mode-toggle selected">Quick start</button><button type="button" data-mode="full" class="mode-toggle">More context</button></div></div>
        <label class="field-label" for="topic">Describe the decision you’re facing</label>
        <textarea id="topic" rows="3" maxlength="1200" placeholder="e.g. Should I leave my stable job to join an early-stage startup?"></textarea>
        <div id="related-decisions" class="related-decisions hidden" aria-live="polite"></div>
        <div id="semantic-search" class="semantic-search hidden">
          <button type="button" class="text-btn" id="find-semantic">Find similar decisions by meaning →</button>
          <small>Sends this topic and up to 50 saved decision topics to Gemini for comparison.</small>
          <div id="semantic-results" aria-live="polite"></div>
        </div>
        <div class="input-meta"><span>Be as specific as you like. Your topic is sent to the AI and search providers to generate this analysis.</span><span id="char-count">0 / 1200</span></div>
        <div class="decision-setup">
          <div class="setup-heading"><span class="setup-index">A</span><div><strong>Name the paths you’re weighing</strong><small>Optional. Add 2–5 options, one per line. If left blank, the analysis compares proceeding with the proposed choice against not proceeding.</small></div></div>
          <div class="option-fields"><textarea id="options-input" rows="3" maxlength="510" placeholder="Option A&#10;Option B&#10;Wait and do nothing for now"></textarea><button type="button" class="text-btn frame-suggest" id="suggest-options">Not sure about the options? Suggest paths →</button></div>
        </div>
        <div class="decision-setup mode-quick" id="setup-quick">
          <div class="quick-priorities"><span>Suggested priorities</span><div class="priority-chips"></div></div>
          <p class="setup-note">You can add or edit priorities in the sidebar.</p>
        </div>
        <div class="decision-setup mode-full hidden" id="setup-full">
          <label class="field-label mind-label" for="mind-changer">What would change your mind?</label>
          <input id="mind-changer" maxlength="400" placeholder="e.g. A commute under 30 minutes, or a lower monthly payment">
          <label class="field-label mind-label" for="decision-context">What should the team know about your situation?</label>
          <textarea id="decision-context" rows="3" maxlength="12000" placeholder="Constraints, budget, timeline, responsibilities, or anything that changes what a good choice looks like."></textarea>
          <div class="visual-attach"><label for="decision-image">Add visual evidence <span>Optional · JPG, PNG, or WebP · up to 5 MB</span></label><input id="decision-image" type="file" accept="image/jpeg,image/png,image/webp"><div class="visual-preview-row"><img id="image-preview" alt="Selected decision evidence" hidden><span id="image-status" role="status">A visual analyst will describe relevant details. The image is sent to Gemini and is not saved.</span><button id="remove-image" type="button" hidden>Remove</button></div></div>
          <p class="setup-note">Your answer helps the judge surface the assumptions that matter most.</p>
        </div>
        <div class="card-divider"></div>
        <div class="criteria-heading"><div><span class="step-number">02</span><h2>What matters most?</h2></div><span class="criteria-hint">Edit criteria in the sidebar</span></div>
        <div class="selected-criteria"></div>
        <div class="setup-preview hidden" id="setup-preview">
          <div class="preview-heading"><span>YOUR SETUP</span><button type="button" class="preview-edit" id="preview-edit">Edit</button></div>
          <div class="preview-section"><span class="preview-label">Decision</span><div class="preview-value" id="preview-topic"></div></div>
          <div class="preview-section"><span class="preview-label">Paths</span><div class="preview-options" id="preview-options"></div></div>
          <div class="preview-section"><span class="preview-label">Priorities</span><div class="preview-value" id="preview-priorities"></div></div>
          <div class="preview-section hidden" id="preview-mind-section"><span class="preview-label">What would change your mind</span><div class="preview-value" id="preview-mind-changer"></div></div>
          <div class="preview-section hidden" id="preview-context-section"><span class="preview-label">Context</span><div class="preview-value" id="preview-context"></div></div>
          <div class="preview-section hidden" id="preview-image-section"><span class="preview-label">Visual evidence</span><div class="preview-value" id="preview-image"></div></div>
        </div>
        <div class="form-error" id="form-error" role="alert"></div>
        <button class="start-button" id="start-debate"><span class="button-copy">Start the debate</span><span class="button-arrow">→</span></button>
        <div class="privacy-foot">Your topic and criteria go to Tavily search. Decision details and context go to AI providers. Images go to Gemini, not web search; image bytes are not saved by this app, but their filename and analysis are. Saved analyses and outcome notes stay with your account.</div>
        <div class="quota-note" id="quota-note" role="status"></div>
        <div class="deployment-warning hidden" id="deployment-warning" role="status"></div>
      </section>
      <section class="loading-card hidden" id="loading-card"><div class="eyebrow"><span class="pulse"></span> LIVE WORKFLOW</div><h2>Testing the decision from every side.</h2><p id="loading-step" role="status">Connecting to the analysis service…</p><ol class="live-stages" id="live-stages"></ol><button type="button" class="secondary-button loading-cancel" id="cancel-analysis">Cancel analysis</button></section>
      <section class="results hidden" id="results"></section>
      <section class="history-view hidden" id="history-view"></section>
      <footer class="page-footer"><span>COUNTERPOINT</span><span>Groq · Gemini · Tavily</span></footer>
    </main>
  </div>
  <dialog id="criteria-dialog"><form method="dialog" class="dialog-card"><button class="dialog-close" aria-label="Close">×</button><span class="eyebrow">PERSONALIZE YOUR DEBATE</span><h2>Your decision criteria</h2><p>Add what you want the judge to prioritize. One per line.</p><textarea id="criteria-input" rows="6"></textarea><div class="dialog-actions"><button class="cancel-button">Cancel</button><button class="save-button" id="save-criteria" value="save">Save criteria</button></div></form></dialog>
  <dialog id="help-dialog"><form method="dialog" class="dialog-card help-card"><button class="dialog-close" aria-label="Close">×</button><span class="eyebrow">A CLEARER WAY TO CHOOSE</span><h2>How Counterpoint works</h2><div class="help-step"><b>01</b><p><strong>Frame the decision.</strong><br>A framing agent identifies assumptions and missing paths. Add context, priorities, and an optional image.</p></div><div class="help-step"><b>02</b><p><strong>Research the evidence.</strong><br>A researcher checks source relevance and can request one additional search on a criterion. Two advocates then make the strongest fair case on each side.</p></div><div class="help-step"><b>03</b><p><strong>Challenge the debate.</strong><br>A red team searches for blind spots before the judge weighs your criteria and gives a confidence-rated view.</p></div><div class="help-step"><b>04</b><p><strong>Stress-test and learn.</strong><br>Use the scorecard and priority sliders to explore alternate scenarios. Record what happened to learn from the decision.</p></div><p class="help-note">Images are sent to Gemini for analysis. AI analysis can be wrong; check source links and verify important facts.</p><button class="save-button">Got it</button></form></dialog>
  <dialog id="sample-dialog" aria-labelledby="sample-brief-title"><form method="dialog" class="dialog-card sample-card"><button class="dialog-close" aria-label="Close sample brief">×</button>${sampleBriefMarkup(sampleBriefData)}</form></dialog>
  <dialog id="password-dialog" aria-labelledby="password-title"><div class="dialog-card"><button class="dialog-close" id="close-password-dialog" aria-label="Close">×</button><span class="eyebrow">ACCOUNT SECURITY</span><h2 id="password-title">Change password</h2><form id="password-form"><label for="current-password">Current password</label><input id="current-password" type="password" autocomplete="current-password" required maxlength="128"><label for="new-password">New password</label><input id="new-password" type="password" autocomplete="new-password" minlength="12" required maxlength="128"><label for="confirm-new-password">Confirm new password</label><input id="confirm-new-password" type="password" autocomplete="new-password" minlength="12" required maxlength="128"><div class="auth-error" id="password-error" role="alert"></div><div class="dialog-actions"><button type="button" class="cancel-button" id="cancel-password">Cancel</button><button type="submit" class="save-button">Update password</button></div></form><p class="help-note">Use at least 12 characters. Other signed-in sessions will be signed out.</p></div></dialog>
  <dialog id="account-dialog" aria-labelledby="account-title"><div class="dialog-card"><button class="dialog-close" id="close-account-dialog" aria-label="Close">×</button><span class="eyebrow">YOUR ACCOUNT</span><h2 id="account-title">Account &amp; data</h2><p class="dialog-card-desc">Export everything Counterpoint stores for you, change your password, or permanently delete your account.</p><div class="dialog-actions account-dialog-actions"><button type="button" class="secondary-button" id="mobile-export-data">Export my data</button><button type="button" class="secondary-button" id="mobile-change-password">Change password</button><button type="button" class="secondary-button account-danger" id="mobile-delete-account">Delete account</button></div></div></dialog>
  <dialog id="frame-dialog" aria-labelledby="frame-title"><div class="dialog-card"><button class="dialog-close" id="close-frame-dialog" aria-label="Close">×</button><span class="eyebrow">SUGGESTED PATHS</span><h2 id="frame-title">Ways to frame this decision</h2><div id="frame-results"><p class="scorecard-note">Thinking…</p></div><label for="frame-options" class="field-label">Suggested options — edit before using</label><textarea id="frame-options" rows="4" maxlength="510"></textarea><div class="auth-error" id="frame-error" role="alert"></div><div class="dialog-actions"><button type="button" class="cancel-button" id="cancel-frame">Cancel</button><button type="button" class="save-button" id="use-frame-options">Use these options</button></div><p class="help-note">These are AI-suggested starting points, not verified facts. Review and edit them before running the analysis.</p></div></dialog>
`;

const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
const setTheme = (theme: "dark" | "light") => {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("counterpoint-theme", theme);
  if (themeMeta) themeMeta.content = theme === "dark" ? "#111b1c" : "#f2f7f4";
  document.querySelectorAll<HTMLButtonElement>(".theme-toggle").forEach((button) => {
    const next = theme === "dark" ? "light" : "dark";
    button.textContent = theme === "dark" ? "☼ Light" : "☾ Dark";
    button.setAttribute("aria-label", `Switch to ${next} theme`);
    button.title = `Switch to ${next} theme`;
  });
};
const savedTheme = localStorage.getItem("counterpoint-theme");
setTheme(savedTheme === "light" ? "light" : "dark");
document.querySelectorAll<HTMLButtonElement>(".theme-toggle").forEach((button) => {
  button.addEventListener("click", () =>
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"),
  );
});

const $ = <T extends HTMLElement>(selector: string) =>
  app.querySelector<T>(selector)!;
const card = $("#decision-card");
const results = $("#results");
const loading = $("#loading-card");
const topicInput = $("#topic") as HTMLTextAreaElement;
const optionsInput = $("#options-input") as HTMLTextAreaElement;
const mindChangerInput = $("#mind-changer") as HTMLInputElement;
const decisionContextInput = $("#decision-context") as HTMLTextAreaElement;
const decisionImageInput = $("#decision-image") as HTMLInputElement;
const imagePreview = $("#image-preview") as HTMLImageElement;
const imageStatus = $("#image-status");

let relatedTimer: number | undefined;
let relatedVersion = 0;
topicInput.addEventListener("input", () => {
  window.clearTimeout(relatedTimer);
  const version = ++relatedVersion;
  const panel = $("#related-decisions");
  panel.classList.add("hidden");
  const topic = topicInput.value.trim();
  $("#semantic-search").classList.toggle("hidden", topic.length < 12);
  $("#semantic-results").replaceChildren();
  if (topic.length < 12 || activeUserId === null) return;
  relatedTimer = window.setTimeout(async () => {
    try {
      const data = await apiRequest<{ matches: { id: number; topic: string; similarity: number }[] }>(
        "/api/insights/similar", { method: "POST", body: JSON.stringify({ topic }) },
      );
      if (version !== relatedVersion || !data.matches.length) return;
      panel.innerHTML = `<span class="argument-label">RELATED SAVED DECISIONS</span>${data.matches.map((item) =>
        `<button type="button" data-related="${item.id}">${escapeHtml(item.topic)} <span>→</span></button>`).join("")}<small>Matched by shared words in your saved topics.</small>`;
      panel.classList.remove("hidden");
      panel.querySelectorAll<HTMLButtonElement>("[data-related]").forEach((button) =>
        button.addEventListener("click", () => void openSavedDecision(Number(button.dataset.related), panel)));
    } catch {
      // Related decisions are optional and should never block the form.
    }
  }, 600);
});

$("#find-semantic").addEventListener("click", async () => {
  const button = $("#find-semantic") as HTMLButtonElement;
  const panel = $("#semantic-results");
  const topic = topicInput.value.trim();
  const version = relatedVersion;
  if (topic.length < 12) return;
  button.disabled = true;
  panel.textContent = "Comparing saved topics…";
  try {
    const data = await apiRequest<{ matches: { id: number; topic: string; similarity: number }[]; searched: number }>(
      "/api/insights/semantic", { method: "POST", body: JSON.stringify({ topic }) },
    );
    if (version !== relatedVersion) return;
    panel.innerHTML = data.matches.length
      ? `<div class="related-decisions"><span class="argument-label">SEMANTIC MATCHES · ${data.searched} TOPICS</span>${data.matches.map((item) =>
          `<button type="button" data-semantic="${item.id}">${escapeHtml(item.topic)} <span>→</span></button>`).join("")}</div>`
      : "No saved decisions to compare yet.";
    panel.querySelectorAll<HTMLButtonElement>("[data-semantic]").forEach((match) =>
      match.addEventListener("click", () => void openSavedDecision(Number(match.dataset.semantic), panel)));
  } catch (error) {
    if (version === relatedVersion) panel.textContent = error instanceof Error ? error.message : "Semantic search failed.";
  } finally {
    button.disabled = false;
  }
});

function renderCriteria() {
  $(".criteria-list").innerHTML =
    criteria
      .map(
        (item, index) =>
          `<div class="criterion"><span class="dot dot-${index % 4}"></span><span>${escapeHtml(item)}</span></div>`,
      )
      .join("") || '<p class="empty-criteria">No criteria yet</p>';
  $(".selected-criteria").innerHTML =
    criteria
      .map(
        (item, index) =>
          `<label class="selected-chip"><i class="dot dot-${index % 4}"></i><span>${escapeHtml(item)}</span><select class="criterion-weight" data-weight-for="${escapeHtml(item)}" aria-label="Priority for ${escapeHtml(item)}"><option value="1" ${criteriaWeights[item] === 1 ? "selected" : ""}>Lower</option><option value="2" ${!criteriaWeights[item] || criteriaWeights[item] === 2 ? "selected" : ""}>Normal</option><option value="3" ${criteriaWeights[item] === 3 ? "selected" : ""}>Highest</option></select></label>`,
      )
      .join("") ||
    '<span class="criteria-hint">No criteria selected. Add some in the sidebar.</span>';
  document.querySelectorAll<HTMLSelectElement>(".criterion-weight").forEach((select) => {
    select.addEventListener("change", () => {
      const name = select.dataset.weightFor;
      if (name) {
        criteriaWeights[name] = Number(select.value);
        saveDraft();
      }
    });
  });
}

function fileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result ?? "");
      const comma = value.indexOf(",");
      if (comma < 0) reject(new Error("The image could not be read."));
      else resolve(value.slice(comma + 1));
    };
    reader.onerror = () => reject(new Error("The image could not be read."));
    reader.readAsDataURL(file);
  });
}

let imagePreviewUrl = "";
decisionImageInput.addEventListener("change", () => {
  const file = decisionImageInput.files?.[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    decisionImageInput.value = "";
    imageStatus.textContent = "Choose an image smaller than 5 MB.";
    return;
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    decisionImageInput.value = "";
    imageStatus.textContent = "Choose a JPG, PNG, or WebP image.";
    return;
  }
  if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
  imagePreviewUrl = URL.createObjectURL(file);
  imagePreview.src = imagePreviewUrl;
  imagePreview.hidden = false;
  $("#remove-image").hidden = false;
  imageStatus.textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB · sent to Gemini for analysis, not saved`;
});
$("#remove-image").addEventListener("click", () => {
  decisionImageInput.value = "";
  if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
  imagePreviewUrl = "";
  imagePreview.removeAttribute("src");
  imagePreview.hidden = true;
  $("#remove-image").hidden = true;
  imageStatus.textContent = "A visual analyst will describe relevant details. The image is sent to Gemini and is not saved.";
});

function updateHistoryCount() {
  $(".history-count").textContent = historyTotal
    ? String(historyTotal)
    : "";
}

let authMode: "login" | "signup" = "login";

function showAuth(mode: "login" | "signup") {
  authMode = mode;
  $("#auth-title").textContent =
    mode === "login" ? "Welcome back." : "Make room to think.";
  $("#auth-intro").textContent =
    mode === "login"
      ? "Sign in to continue to your saved decisions."
      : "Create an account to keep your decisions in one place.";
  $("#auth-submit-label").textContent =
    mode === "login" ? "Sign in" : "Create account";
  document
    .querySelectorAll<HTMLButtonElement>("[data-auth-mode]")
    .forEach((tab) => {
      const selected = tab.dataset.authMode === mode;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-selected", String(selected));
    });
  const confirmField = $("#confirm-password-field");
  confirmField.hidden = mode !== "signup";
  const confirmPassword = $("#auth-confirm-password") as HTMLInputElement;
  confirmPassword.required = mode === "signup";
  confirmPassword.value = "";
  const passwordInput = $("#auth-password") as HTMLInputElement;
  passwordInput.type = "password";
  confirmPassword.type = "password";
  $("#toggle-password").textContent = "Show";
  $("#toggle-password").setAttribute("aria-label", "Show password");
  passwordInput.autocomplete =
    mode === "login" ? "current-password" : "new-password";
  passwordInput.minLength = mode === "login" ? 1 : 12;
  passwordInput.placeholder =
    mode === "login" ? "Your password" : "At least 12 characters";
  $("#auth-error").textContent = "";
}

async function loadQuota() {
  const note = $("#quota-note");
  try {
    const data = await apiRequest<{
      quotas: Record<
        string,
        { limit: number; used: number; remaining: number; resets_at: number | null }
      >;
    }>("/api/quota");
    const analysis = data.quotas["decision-analysis"];
    const framing = data.quotas["decision-framing"];
    if (!analysis) {
      note.textContent = "";
      return;
    }
    const parts = ["Free plan"];
    if (analysis.remaining > 0) {
      parts.push(`${analysis.remaining} of ${analysis.limit} analyses left in this window`);
    } else {
      const reset = analysis.resets_at
        ? new Date(analysis.resets_at * 1000).toLocaleTimeString(undefined, {
            hour: "numeric",
            minute: "2-digit",
          })
        : "";
      parts.push(`analysis limit reached — it resets ${reset || "soon"}`);
    }
    if (framing) {
      parts.push(
        framing.remaining > 0
          ? `${framing.remaining} of ${framing.limit} path suggestions left`
          : "path suggestions limit reached",
      );
    }
    note.textContent = `${parts.join(" · ")}.`;
  } catch {
    note.textContent = "";
  }
}

async function checkDeploymentContract() {
  try {
    const contract = await apiRequest<{
      options?: { maximum?: number };
      history?: { pagination?: boolean };
    }>("/api/version");
    const maximumOptions = contract.options?.maximum;
    if (
      typeof maximumOptions !== "number" ||
      contract.history?.pagination !== true
    ) {
      throw new Error("The API returned an invalid version contract.");
    }
    if (maximumOptions < 5) {
      $("#deployment-warning").textContent =
        "This deployment is outdated and currently supports only two options. The latest client supports up to five.";
      $("#deployment-warning").classList.remove("hidden");
    }
  } catch (error) {
    const reason = error instanceof Error ? ` (${error.message})` : "";
    $("#deployment-warning").textContent =
      `Could not verify API compatibility${reason}. This backend may be outdated; context, image analysis, and saved decision features may not work.`;
    $("#deployment-warning").classList.remove("hidden");
  }
}

async function loadHistory(page = 0) {
  const offset = page * HISTORY_PAGE_SIZE;
  const data = await apiRequest<{
    decisions: DebateResult[];
    total: number;
    outcomes: number;
  }>(`/api/decisions?limit=${HISTORY_PAGE_SIZE}&offset=${offset}`);
  if (
    !Array.isArray(data.decisions) ||
    !Number.isInteger(data.total) ||
    !Number.isInteger(data.outcomes)
  ) {
    throw new Error("The API returned an incompatible decision history response.");
  }
  history = data.decisions;
  historyTotal = data.total;
  historyOutcomes = data.outcomes;
  historyPage = page;
  updateHistoryCount();
}

function enterWorkspace(user: { id: number; email: string }) {
  if (activeUserId !== user.id) {
    activeUserId = user.id;
    insightSummary = null;
    history = [];
    historyTotal = 0;
    historyOutcomes = 0;
    criteria = [...starterCriteria];
    criteriaWeights = Object.fromEntries(starterCriteria.map((item) => [item, 2]));
    topicInput.value = "";
    optionsInput.value = "";
    mindChangerInput.value = "";
    decisionContextInput.value = "";
    $("#remove-image").click();
    restoreDraft();
    renderCriteria();
    $("#char-count").textContent = `${topicInput.value.length} / 1200`;
  }
  $("#user-email").textContent = user.email;
  $("#landing-view").classList.add("hidden");
  $("#auth-view").classList.add("hidden");
  $(".app-shell").classList.remove("hidden");
  showView(topicInput.value.trim() ? "form" : "overview");
  void checkDeploymentContract();
  void loadQuota();
  void loadHistory().then(() => {
    if (!$("#workspace-overview").classList.contains("hidden")) renderOverview();
  }).catch((error) => {
    $("#form-error").textContent = error.message;
  });
}

function showView(view: "form" | "history" | "overview") {
  const isHistory = view === "history";
  const isOverview = view === "overview";
  card.classList.toggle("hidden", isHistory || isOverview);
  $(".intro").classList.toggle("hidden", isHistory || isOverview);
  $("#workspace-overview").classList.toggle("hidden", !isOverview);
  results.classList.add("hidden");
  loading.classList.add("hidden");
  $("#history-view").classList.toggle("hidden", !isHistory);
  $("#new-decision").classList.toggle("active", !isHistory && !isOverview);
  $("#show-overview").classList.toggle("active", isOverview);
  $("#show-history").classList.toggle("active", isHistory);
  app.querySelectorAll<HTMLButtonElement>("[data-mobile-action]").forEach((button) => {
    const selected = button.dataset.mobileAction === (isHistory ? "history" : isOverview ? "overview" : "new");
    if (selected) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  $(".breadcrumb").innerHTML = isHistory
    ? "Decisions <span>/</span> <b>History</b>"
    : isOverview ? "Workspace <span>/</span> <b>Overview</b>" : "Decisions <span>/</span> <b>New decision</b>";
  if (isHistory) {
    renderHistory();
    void loadHistory()
      .then(() => {
        if (!$("#history-view").classList.contains("hidden")) renderHistory();
      })
      .catch((error) => {
        $("#form-error").textContent =
          error instanceof Error ? error.message : "Could not refresh decision history.";
      });
  }
  if (isOverview) {
    renderOverview();
    void refreshOverview();
  }
}

type InsightSummary = {
  decisions: number;
  revisits_due: number;
  outcomes: { recorded: number; rated: number; helpful: number; partly: number; unhelpful: number };
};
let insightSummary: InsightSummary | null = null;

async function refreshOverview() {
  try {
    insightSummary = await apiRequest<InsightSummary>("/api/insights");
    if (!$("#workspace-overview").classList.contains("hidden")) renderOverview();
  } catch {
    const status = $("#overview-status");
    if (status) status.textContent = "Overview statistics are temporarily unavailable.";
  }
}

function renderOverview() {
  const view = $("#workspace-overview");
  const summary = insightSummary;
  const recent = history.slice(0, 4);
  view.innerHTML = `<div class="overview-hero"><div class="eyebrow"><span class="pulse"></span> YOUR WORKSPACE</div><h1>Decision overview.</h1><p>Review your decisions, track outcomes, and start a new analysis.</p><button class="start-button compact" id="overview-new"><span class="button-copy">New decision</span><span class="button-arrow">→</span></button></div>
    <div class="overview-stats">${[
      ["Saved decisions", summary ? String(summary.decisions) : "—"],
      ["Outcomes recorded", summary ? String(summary.outcomes.recorded) : "—"],
      ["Revisits due", summary ? String(summary.revisits_due) : "—"],
      ["Rated helpful", summary && summary.outcomes.rated ? summary.outcomes.helpful + " / " + summary.outcomes.rated : "—"],
    ].map(([label, value]) => `<div class="overview-stat"><span>${label}</span><strong>${value}</strong></div>`).join("")}</div>
    <p id="overview-status" role="status"></p>
    <div class="overview-heading"><h2>Recent decisions</h2><button class="text-btn" id="overview-history">View history →</button></div>
    <div class="overview-recent">${recent.length ? recent.map((item) => `<button class="overview-decision" data-open-decision="${item.id}"><span><strong>${escapeHtml(item.topic)}</strong><small>${item.created_at ? formatDay(item.created_at) : "Saved decision"} · ${item.outcome?.choice ? "Outcome recorded" : "Awaiting outcome"}</small></span><span>→</span></button>`).join("") : '<div class="overview-empty">Your saved decisions will appear here after your first analysis.</div>'}</div>
    <div class="overview-workflow"><span class="eyebrow">ANALYSIS WORKFLOW</span><h2>From question to decision</h2><p>Framing and research inform separate cases, critical review, criteria scoring, and final synthesis.</p><div class="overview-steps"><span>Frame</span><b>→</b><span>Research</span><b>→</b><span>Compare</span><b>→</b><span>Review</span><b>→</b><span>Synthesize</span></div></div>`;
  view.querySelector("#overview-new")?.addEventListener("click", () => $("#new-decision").click());
  view.querySelector("#overview-history")?.addEventListener("click", () => showView("history"));
  view.querySelectorAll<HTMLButtonElement>("[data-open-decision]").forEach((button) =>
    button.addEventListener("click", () => void openSavedDecision(Number(button.dataset.openDecision), view)));
}

async function openSavedDecision(id: number, statusParent: HTMLElement) {
  try {
    const decision = await apiRequest<DebateResult>(`/api/decisions/${id}`);
    displayResult(decision, false);
  } catch (error) {
    const status = document.createElement("p");
    status.className = "form-error";
    status.textContent = error instanceof Error ? error.message : "Could not open this decision.";
    statusParent.append(status);
  }
}

function historyPreview(text: string) {
  const plainText = text
    .replace(/^\s*[-*_]{3,}\s*$/gm, "")
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  return plainText.length > 115 ? `${plainText.slice(0, 115)}…` : plainText;
}

function calculateWeightedTotals(
  scorecard: NonNullable<DebateResult["scorecard"]>,
  options: string[],
  criteria: string[],
  weights: Record<string, number>,
): NonNullable<DebateResult["weighted_totals"]> {
  return options.map((option) => {
    let weightedSum = 0;
    let totalWeight = 0;
    let scoredCriteria = 0;
    for (const row of scorecard) {
      if (
        row.option !== option ||
        typeof row.score !== "number" ||
        !Number.isFinite(row.score)
      ) {
        continue;
      }
      const weight = weights[row.criterion] ?? 2;
      weightedSum += row.score * weight;
      totalWeight += weight;
      scoredCriteria += 1;
    }
    const weightedScore = totalWeight ? weightedSum / totalWeight : null;
    return {
      option,
      weighted_score:
        weightedScore === null ? null : Number(weightedScore.toFixed(2)),
      scored_criteria: scoredCriteria,
      total_criteria: criteria.length,
    };
  });
}

function updateWeightedTotals(results: HTMLElement, result: DebateResult) {
  const weights = Object.fromEntries(
    Array.from(
      results.querySelectorAll<HTMLInputElement>("[data-scenario-weight]"),
    ).map((input) => [input.dataset.scenarioWeight!, Number(input.value)]),
  );
  const options = result.comparison_options ?? result.options ?? [];
  result.weighted_totals = calculateWeightedTotals(
    result.scorecard ?? [],
    options,
    result.criteria,
    weights,
  );
  result.weighted_totals.forEach((total, index) => {
    const cell = results.querySelector<HTMLElement>(
      `[data-weighted-option="${index}"]`,
    );
    const score = cell?.querySelector("strong");
    const coverage = cell?.querySelector("small");
    if (score) {
      score.textContent =
        total.weighted_score === null
          ? "No estimate"
          : `${total.weighted_score.toFixed(2)} / 5`;
    }
    if (coverage) {
      coverage.textContent = `${total.scored_criteria}/${total.total_criteria} criteria`;
    }
  });
}

function renderHistory() {
  const view = $("#history-view");
  const firstItem = historyTotal ? historyPage * HISTORY_PAGE_SIZE + 1 : 0;
  const lastItem = Math.min((historyPage + 1) * HISTORY_PAGE_SIZE, historyTotal);
  const pageCount = Math.ceil(historyTotal / HISTORY_PAGE_SIZE);
  view.innerHTML = `<div class="history-header"><div><div class="eyebrow">YOUR PAST DECISIONS</div><h2>Decision history</h2><p>${historyTotal} saved decisions · ${historyOutcomes} outcomes recorded</p></div><div class="history-actions">${historyOutcomes >= 2 ? '<button class="secondary-button" id="learning-review">Review what you learned</button>' : ""}${historyTotal ? '<button class="clear-history" id="clear-history">Clear history</button>' : ""}</div></div>${history.length ? `<div class="history-list">${history.map((item, index) => `<button class="history-item" data-history="${index}"><span class="history-icon">✳</span><span><strong>${escapeHtml(item.topic)}</strong><small>${escapeHtml(historyPreview(item.verdict))}</small>${item.outcome?.choice ? `<small class="history-outcome">Outcome: ${escapeHtml(item.outcome.choice)}</small>` : ""}${item.revisit_at ? `<small class="history-revisit${item.revisit_at * 1000 <= Date.now() ? " is-due" : ""}">Revisit ${formatDay(item.revisit_at)}${item.revisit_at * 1000 <= Date.now() ? " · due" : ""}</small>` : ""}</span><span class="history-arrow">→</span></button>`).join("")}</div>${pageCount > 1 ? `<nav class="history-pagination" aria-label="Decision history pages"><button class="secondary-button" id="history-previous" ${historyPage === 0 ? "disabled" : ""}>Previous</button><span>Showing ${firstItem}–${lastItem} of ${historyTotal}</span><button class="secondary-button" id="history-next" ${historyPage + 1 >= pageCount ? "disabled" : ""}>Next</button></nav>` : ""}` : '<div class="empty-history"><span>◷</span><h3>No decisions yet</h3><p>Your completed debates will appear here.</p><button class="save-button" id="history-new">Start a decision</button></div>'}<div class="learning-review-result" id="learning-review-result"></div>`;
  view
    .querySelector("#history-new")
    ?.addEventListener("click", () => showView("form"));
  const changePage = async (page: number) => {
    try {
      await loadHistory(page);
      renderHistory();
    } catch (error) {
      view.insertAdjacentHTML(
        "afterbegin",
        `<p class="form-error">${escapeHtml(error instanceof Error ? error.message : "Could not load this history page.")}</p>`,
      );
    }
  };
  view.querySelector("#history-previous")?.addEventListener("click", () => {
    void changePage(historyPage - 1);
  });
  view.querySelector("#history-next")?.addEventListener("click", () => {
    void changePage(historyPage + 1);
  });
  view.querySelector("#clear-history")?.addEventListener("click", async () => {
    if (
      !window.confirm("Permanently clear all decisions saved to this account?")
    )
      return;
    try {
      await apiRequest("/api/decisions", { method: "DELETE" });
      history = [];
      historyTotal = 0;
      historyOutcomes = 0;
      historyPage = 0;
      updateHistoryCount();
      renderHistory();
    } catch (error) {
      view.insertAdjacentHTML(
        "afterbegin",
        `<p class="form-error">${escapeHtml(error instanceof Error ? error.message : "Could not clear history.")}</p>`,
      );
    }
  });
  view.querySelector("#learning-review")?.addEventListener("click", async (event) => {
    const button = event.currentTarget as HTMLButtonElement;
    const result = view.querySelector<HTMLElement>("#learning-review-result")!;
    button.disabled = true;
    button.textContent = "Reviewing outcomes…";
    result.textContent = "Comparing your reported choices, notes, and evidence across decisions. These details are sent to Gemini for this review.";
    try {
      const review = await apiRequest<{ review: string; outcomes_reviewed: number }>(
        "/api/decisions/learning-review",
        { method: "POST" },
      );
      result.innerHTML = `<div class="eyebrow">LEARNING REVIEW · ${review.outcomes_reviewed} REPORTED OUTCOMES</div>${formatText(review.review)}`;
    } catch (cause) {
      result.textContent = cause instanceof Error ? cause.message : "Could not create a learning review.";
    } finally {
      button.disabled = false;
      button.textContent = "Review what you learned";
    }
  });
  view
    .querySelectorAll<HTMLButtonElement>("[data-history]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        displayResult(history[Number(button.dataset.history)], false),
      ),
    );
}

function formatScenarioLabel(scenario: NonNullable<DebateResult["scenarios"]>[number]) {
  const priorities = Object.entries(scenario.weights)
    .map(([criterion, weight]) => `${criterion}: ${weight === 3 ? "highest" : weight === 1 ? "lower" : "normal"}`)
    .join(" · ");
  return [scenario.assumption, priorities].filter(Boolean).map((value) => escapeHtml(value ?? "")).join(" · ");
}

function workflowTrailMarkup(completed: boolean) {
  const stages = ["Frame", "Research", "Advocate", "Red team", "Judge"];
  return `<ol class="workflow-trail ${completed ? "is-complete" : "is-running"}" aria-label="Analysis workflow">${stages.map((stage, index) => `<li data-workflow-stage="${index}"><span class="workflow-index">0${index + 1}</span><strong>${stage}</strong>${completed ? '<span class="workflow-status">Done</span>' : '<span class="workflow-status">Queued</span>'}</li>`).join("")}</ol>`;
}

function renderLiveStages(stages: Map<string, StageEvent["status"]>, includeImage: boolean) {
  const order = ["frame", ...(includeImage ? ["image"] : []), "search", "research",
    ...(stages.has("research-followup") ? ["research-followup"] : []),
    "advocate-for", "advocate-against", "red-team", "scorecard", "judge"];
  $("#live-stages").innerHTML = order.map((stage) => {
    const status = stages.get(stage) ?? "queued";
    const label = { queued: "Queued", running: "Running", complete: "Done", failed: "Failed" }[status];
    return `<li class="stage-${status}"><span class="stage-dot" aria-hidden="true"></span><strong>${stageLabels[stage]}</strong><small>${label}</small></li>`;
  }).join("");
}

function reviewEntry(review: TargetedReview, sourceCount: number) {
  return `<article class="scenario-result"><span class="argument-label">${review.role === "critic" ? "CRITICAL REVIEW" : "JUDGE REVIEW"} · ${formatDay(review.created_at)}</span>
    ${review.focus ? `<p class="review-focus">Focus: ${escapeHtml(review.focus)}</p>` : ""}${formatText(review.content, sourceCount)}</article>`;
}

function attachTargetedReviews(result: DebateResult) {
  if (!result.id) return;
  const saved = (result.analysis?.reviews as TargetedReview[] | undefined) ?? [];
  const anchor = results.querySelector(".decision-panels") ?? results.querySelector(".verdict-card");
  anchor?.insertAdjacentHTML("afterend", `<section class="scenario-panel targeted-review">
    <span class="argument-label">FOCUSED REVIEW</span><h3>Revisit one part of the brief</h3>
    <p>Ask the critic or judge to review the saved evidence. The original recommendation stays unchanged.</p>
    <label for="review-role">Reviewer</label><select id="review-role"><option value="critic">Critic</option><option value="judge">Judge</option></select>
    <label for="review-focus">What should they examine?</label><textarea id="review-focus" maxlength="1000" rows="2" placeholder="e.g. Check the assumption about monthly costs"></textarea>
    <button class="secondary-button" id="run-review">Request review</button><span id="review-status" role="status"></span>
    <div id="review-history">${saved.map((review) => reviewEntry(review, result.sources?.length ?? 0)).join("")}</div></section>`);
  $("#run-review").addEventListener("click", async () => {
    const button = $("#run-review") as HTMLButtonElement;
    const status = $("#review-status");
    const role = ($("#review-role") as HTMLSelectElement).value;
    const focus = ($("#review-focus") as HTMLTextAreaElement).value.trim();
    button.disabled = true;
    status.textContent = "Reviewing the saved brief…";
    try {
      const data = await apiRequest<{ review: TargetedReview }>(`/api/decisions/${result.id}/review`, {
        method: "POST", body: JSON.stringify({ role, focus }),
      });
      $("#review-history").insertAdjacentHTML("afterbegin", reviewEntry(data.review, result.sources?.length ?? 0));
      result.analysis = { ...result.analysis, reviews: [...saved, data.review].slice(-8) };
      saved.push(data.review);
      status.textContent = "Review saved.";
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "Review could not be completed.";
    } finally {
      button.disabled = false;
    }
  });
}

function agentWorkflowMarkup(result: DebateResult) {
  const sources = result.sources?.length ?? 0;
  const userInputs = [
    `Decision: ${result.topic}`,
    ...(result.options ?? []).map((option) => `Option: ${option}`),
    ...(result.criteria ?? []).map((criterion) => `Priority: ${criterion} (${result.weights?.[criterion] === 3 ? "high" : result.weights?.[criterion] === 1 ? "lower" : "normal"})`),
    ...(result.context ? [`Context supplied by you: ${result.context}`] : []),
    ...(result.mind_changer ? [`Your decision test: ${result.mind_changer}`] : []),
  ].map(escapeHtml).join("<br>");
  const sourceLinks = (result.sources ?? []).map((source, index) => {
    const url = /^https?:\/\//i.test(source.url) ? source.url : "#";
    return `<li><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">[${index + 1}] ${escapeHtml(source.title)}</a> <span class="source-provenance">retrieved; not independently verified</span></li>`;
  }).join("");
  const commonInput = `${userInputs}<p class="provenance-explainer">User-provided details are taken as supplied; the system does not independently verify them.</p>`;
  const visualInput = result.image_analysis ? `<p>AI visual interpretation supplied to this role:</p>${formatText(result.image_analysis, sources)}` : "";
  const evaluatorInput = (result.scorecard ?? []).map((item) => `<p>${escapeHtml(item.option || "Option")} / ${escapeHtml(item.criterion)}: ${item.score == null ? "No estimate returned" : `${Math.max(0, Math.min(5, Number(item.score) || 0))}/5`} - ${formatText(item.reasoning, sources)}</p>`).join("");
  const cards = [
    { name: "Framer", label: "AI-generated framing, unknowns, and assumptions", input: `${commonInput || "Decision topic and criteria supplied in the form."}<p>Role: frame the choice, identify unknowns, and suggest research angles.</p>`, uncertainty: "Identifies missing information and assumptions; these are prompts for review, not verified facts.", body: formatText(result.framing || "No framing notes were returned.", sources) },
    { name: "Research", label: "AI-generated source assessment", input: `${formatText(result.framing || "Decision topic and criteria.", sources)}${sourceLinks ? `<ul>${sourceLinks}</ul>` : "No search results were retrieved."}`, uncertainty: "Search snippets may be incomplete, outdated, or irrelevant. Their claims have not been independently verified.", body: formatText(result.research_review || "No research appraisal was returned.", sources) },
    { name: "Advocate", label: "AI-generated arguments", input: `${commonInput}<p>Framing:</p>${formatText(result.framing || "No framing returned.", sources)}<p>Research assessment:</p>${formatText(result.research_review || "No assessment returned.", sources)}${sourceLinks ? `<p>Retrieved sources supplied to the advocates:</p><ul>${sourceLinks}</ul>` : "<p>No search sources were supplied.</p>"}${result.image_analysis ? `<p>AI visual interpretation supplied:</p>${formatText(result.image_analysis, sources)}` : ""}`, uncertainty: "Arguments interpret supplied context and retrieved material; unsupported points may rely on assumptions.", body: `<section class="agent-side"><b>Case for</b>${formatText(result.for, sources)}</section><section class="agent-side"><b>Case against</b>${formatText(result.against, sources)}</section>` },
    { name: "Red team", label: "AI-generated critique", input: `<p>Reviews the advocate cases, user-supplied decision details, research assessment, and retrieved sources.</p>${commonInput}${visualInput}<p>Case for:</p>${formatText(result.for, sources)}<p>Case against:</p>${formatText(result.against, sources)}<p>Research assessment:</p>${formatText(result.research_review || "No assessment returned.", sources)}${sourceLinks ? `<ul>${sourceLinks}</ul>` : "<p>No search sources were supplied.</p>"}`, uncertainty: "The critique can miss risks or alternatives; it is not an exhaustive review.", body: formatText(result.red_team || "No red-team review was returned.", sources) },
    { name: "Judge", label: "AI-generated recommendation", input: `<p>Considers user-supplied details, evidence, both advocate cases, the red-team review, and the parallel option-by-criterion assessment.</p>${commonInput}${visualInput}<p>Case for:</p>${formatText(result.for, sources)}<p>Case against:</p>${formatText(result.against, sources)}<p>Red-team review:</p>${formatText(result.red_team || "No review returned.", sources)}<p>Research assessment:</p>${formatText(result.research_review || "No assessment returned.", sources)}<p>Parallel criteria evaluator input to Judge:</p>${evaluatorInput}${sourceLinks ? `<ul>${sourceLinks}</ul>` : "<p>No search sources were supplied.</p>"}`, uncertainty: `Confidence: ${escapeHtml(result.confidence ?? "Medium")}. Scores are rough AI judgments, not measurements. The recommendation can be wrong or incomplete.`, body: `${formatText(result.verdict, sources)}${result.scorecard?.length ? `<h4>Criteria evaluator contribution (parallel to red-team review)</h4>${result.scorecard.map((item) => `<p><strong>${escapeHtml(item.option || "Option")} / ${escapeHtml(item.criterion)}:</strong> ${item.score == null ? "No estimate returned" : `${Math.max(0, Math.min(5, Number(item.score) || 0))}/5`}; ${formatText(item.reasoning, sources)}</p>`).join("")}` : ""}${result.change_triggers?.length ? `<h4>AI-generated change triggers</h4><ul>${result.change_triggers.map((trigger) => `<li>${escapeHtml(trigger)}</li>`).join("")}</ul>` : ""}` },
  ];
  return `<section class="agent-workflow"><div class="agent-workflow-heading"><div><span class="eyebrow">COORDINATED MODEL WORKFLOW</span><h3>How this brief was built</h3></div><span class="workflow-key">The researcher can request one additional search on a criterion. The coordinator runs independent stages in parallel.</span></div>${workflowTrailMarkup(true)}<p class="workflow-responsibility">This brief supports your judgment. A person remains responsible for verifying important facts and deciding whether to take any consequential action.</p><div class="workflow-disclosures">${cards.map((card, index) => `<details class="workflow-agent"><summary><span class="workflow-index">0${index + 1}</span><strong>${card.name}</strong><span class="provenance-chip provenance-inference">${card.label}</span><span class="disclosure-caret" aria-hidden="true"></span></summary><div class="workflow-agent-body"><div class="workflow-field"><b>Input</b><div>${card.input}</div></div><div class="workflow-field"><b>Contribution</b><div>${card.body}</div></div><div class="workflow-field workflow-uncertainty"><b>Uncertainty and limits</b><p>${card.uncertainty}</p></div></div></details>`).join("")}</div></section>`;
}

function sourceDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function formatRetrievedDate(timestamp?: number) {
  if (!timestamp || !Number.isFinite(timestamp)) return "";
  const date = new Date(timestamp * 1000);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function formatDay(timestamp: number) {
  return new Date(timestamp * 1000).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function toDateInput(timestamp?: number | null) {
  if (!timestamp) return "";
  const date = new Date(timestamp * 1000);
  if (Number.isNaN(date.getTime())) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function lifecycleMarkup(result: DebateResult) {
  const events: { at: number; label: string }[] = [];
  if (result.created_at) {
    events.push({ at: result.created_at, label: "Analysis completed" });
  }
  (result.scenarios ?? []).forEach((scenario) => {
    if (scenario.created_at) {
      events.push({
        at: scenario.created_at,
        label: `Scenario tested${scenario.assumption ? ` — ${historyPreview(scenario.assumption)}` : " (priorities changed)"}`,
      });
    }
  });
  if (result.outcome?.updated_at) {
    events.push({
      at: result.outcome.updated_at,
      label: `Outcome recorded — ${result.outcome.choice}`,
    });
  }
  events.sort((a, b) => a.at - b.at);
  const revisitRow = result.id
    ? `<div class="revisit-row"><label for="revisit-date">Revisit this decision <span>Optional · appears in your history</span></label><div class="revisit-controls"><input type="date" id="revisit-date" value="${toDateInput(result.revisit_at)}"><button type="button" class="secondary-button" id="save-revisit">Save date</button><button type="button" class="text-btn" id="clear-revisit">Clear</button><span id="revisit-status" role="status"></span></div><small>No reminders are sent — this is a personal note for when to look at the choice again.</small></div>`
    : "";
  return `<section class="lifecycle-card"><span class="argument-label">DECISION TIMELINE</span>${events.length ? `<ol class="decision-timeline">${events.map((event) => `<li><time datetime="${new Date(event.at * 1000).toISOString()}">${formatDay(event.at)}</time><span>${escapeHtml(event.label)}</span></li>`).join("")}</ol>` : '<p class="scorecard-note">No dated events yet.</p>'}${revisitRow}</section>`;
}

function bindLifecycle(result: DebateResult) {
  const card = results.querySelector(".lifecycle-card");
  if (!card || !result.id) return;
  const saveRevisit = async (revisitAt: number | null) => {
    const status = card.querySelector<HTMLElement>("#revisit-status");
    try {
      const response = await apiRequest<{ revisit_at: number | null }>(
        `/api/decisions/${result.id}/revisit`,
        { method: "PATCH", body: JSON.stringify({ revisit_at: revisitAt }) },
      );
      result.revisit_at = response.revisit_at;
      const current = results.querySelector(".lifecycle-card");
      if (current) {
        current.outerHTML = lifecycleMarkup(result);
        bindLifecycle(result);
      }
      const freshStatus = results.querySelector<HTMLElement>("#revisit-status");
      if (freshStatus) {
        freshStatus.textContent = revisitAt
          ? `Revisit set for ${formatDay(revisitAt)}.`
          : "Revisit date cleared.";
      }
    } catch (cause) {
      if (status) {
        status.textContent =
          cause instanceof Error ? cause.message : "Could not save the revisit date.";
      }
    }
  };
  card.querySelector("#save-revisit")?.addEventListener("click", () => {
    const input = card.querySelector<HTMLInputElement>("#revisit-date");
    const raw = input?.value ?? "";
    if (!raw) {
      void saveRevisit(null);
      return;
    }
    const revisitAt = Math.floor(new Date(`${raw}T00:00:00`).getTime() / 1000);
    if (!Number.isFinite(revisitAt)) {
      const status = card.querySelector<HTMLElement>("#revisit-status");
      if (status) status.textContent = "Pick a valid date first.";
      return;
    }
    void saveRevisit(revisitAt);
  });
  card.querySelector("#clear-revisit")?.addEventListener("click", () => {
    void saveRevisit(null);
  });
}

function buildObservatoryPaths(result: DebateResult): ObservatoryPath[] {
  const options =
    result.comparison_options?.length
      ? result.comparison_options
      : result.options ?? [];
  const sourceCount = result.sources?.length ?? 0;
  return options.map((option) => {
    const rows = (result.scorecard ?? []).filter(
      (row) => row.option === option,
    );
    const scored = rows.filter(
      (row): row is typeof row & { score: number } =>
        typeof row.score === "number" && Number.isFinite(row.score),
    );
    const cited = [
      ...new Set(
        rows
          .flatMap((row) => row.sources ?? [])
          .map((n) => Math.trunc(Number(n)))
          .filter((n) => n >= 1 && n <= sourceCount),
      ),
    ].sort((a, b) => a - b);
    const evidence = scored.length
      ? `${scored.length}/${result.criteria.length} criteria scored${
          cited.length
            ? ` · cited sources ${cited.map((n) => `[${n}]`).join(" ")}`
            : " · no sources cited"
        }`
      : "No criterion estimates were returned for this path.";
    const ranked = [...scored].sort((a, b) => (a.score ?? 0) - (b.score ?? 0));
    const weakest = ranked[0];
    const strongest = ranked[ranked.length - 1];
    const total = result.weighted_totals?.find((item) => item.option === option);
    const inference =
      total?.weighted_score != null
        ? `Weighted estimate ${total.weighted_score.toFixed(2)}/5 across ${total.scored_criteria}/${total.total_criteria} criteria${
            strongest && weakest !== strongest
              ? `; strongest fit on "${strongest.criterion}", weakest on "${weakest.criterion}"`
              : strongest
                ? `; scored on "${strongest.criterion}"`
                : ""
          }`
        : "Not enough scored criteria for a weighted estimate.";
    const faultLine = weakest?.reasoning
      ? `Weakest area — ${weakest.criterion}: ${historyPreview(weakest.reasoning)}`
      : result.change_triggers?.length
        ? `Watch for: ${historyPreview(result.change_triggers[0])}`
        : "No fault line was returned for this path.";
    return { option, evidence, inference, faultLine };
  });
}

function displayResult(result: DebateResult, save = true) {
  if (save) {
    history = [result];
    historyTotal += 1;
    historyPage = 0;
    updateHistoryCount();
    clearDraft();
    void loadHistory().then(() => {
      if (!$("#history-view").classList.contains("hidden")) renderHistory();
    }).catch((error) => {
      $("#form-error").textContent = error instanceof Error ? error.message : "Could not refresh decision history.";
    });
  }
  showView("form");
  $(".intro").classList.add("hidden");
  card.classList.add("hidden");
  results.classList.remove("hidden");
  if (result.sources?.length) {
    const seenUrls = new Set<string>();
    result.sources = result.sources.filter((source) => {
      const key = source.url.trim().toLowerCase().replace(/\/+$/, "");
      if (!key || seenUrls.has(key)) return false;
      seenUrls.add(key);
      return true;
    });
  }
  const retrievedDate = formatRetrievedDate(result.created_at);
  const sourcesHtml = (result.sources ?? []).length
    ? `<section class="sources-card"><div class="sources-heading"><span class="argument-label">RESEARCH SOURCES</span><span>${result.sources!.length} retrieved result${result.sources!.length === 1 ? "" : "s"}</span></div><div class="sources-list">${result
        .sources!.map((source, index) => {
          const safeUrl = /^https?:\/\//i.test(source.url) ? source.url : "#";
          const domain = sourceDomain(source.url);
          const date = source.published_date ? ` · Published ${escapeHtml(source.published_date)}` : "";
          const retrieved = retrievedDate ? ` · Retrieved ${retrievedDate}` : "";
          return `<a class="source-item" id="source-${index + 1}" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer"><span class="source-number">[${index + 1}]</span><span><strong>${escapeHtml(source.title)}</strong><small class="source-provenance">Retrieved result; not independently verified${date}${retrieved}</small><small>${escapeHtml(domain || source.url)}</small></span><span class="source-arrow">↗</span></a>`;
        })
        .join("")}</div></section>`
    : '<div class="evidence-note"><span>ⓘ</span><p>No search sources were returned. Treat factual claims as unverified.</p></div>';
  results.innerHTML = `<button class="back-link" id="back-to-form">← New decision</button><div class="result-heading"><div class="eyebrow"><span class="pulse"></span> DEBATE COMPLETE</div><h2>Your decision, examined.</h2><p class="result-topic">${escapeHtml(result.topic)}</p></div><div class="evidence-note"><span>ⓘ</span><p><strong>Evidence-led, still an AI analysis.</strong> The advocates use the linked search results where relevant. Verify important claims and consider how well each source applies to your situation.</p></div>${sourcesHtml}<article class="verdict-card"><div class="verdict-head"><span class="verdict-icon">✦</span><div><span class="argument-label">THE JUDGE’S VIEW</span><h3>A considered recommendation</h3></div></div><div class="verdict-copy">${formatText(result.verdict, result.sources?.length ?? 0)}</div></article><div class="result-actions"><button class="secondary-button" id="copy-result">Copy summary</button><button class="secondary-button" id="download-brief">Download decision brief</button>${result.id ? '<button class="secondary-button" id="delete-decision">Delete decision</button><span id="delete-status" role="status"></span>' : ""}<button class="start-button compact" id="another-decision"><span class="button-copy">Try another decision</span><span class="button-arrow">→</span></button></div>`;
  results.querySelector(".evidence-note")?.insertAdjacentHTML("afterend", agentWorkflowMarkup(result));
  const workflow = result.analysis?.workflow as {
    research_focus?: string | null;
    followup_criterion?: string | null;
    stage_seconds?: Record<string, number>;
  } | undefined;
  if (workflow) {
    const details = [
      workflow.research_focus ? "Initial research focus: " + workflow.research_focus : "Initial research covered the supplied criteria.",
      workflow.followup_criterion ? "Additional search: " + workflow.followup_criterion : "No additional search requested.",
    ];
    results.querySelector(".agent-workflow")?.insertAdjacentHTML("afterbegin",
      `<div class="workflow-plan"><span class="argument-label">EXECUTION SUMMARY</span>${details.map((detail) => `<p>${escapeHtml(detail)}</p>`).join("")}</div>`);
  }
  const verdictCard = results.querySelector(".verdict-card");
  const evidenceNote = results.querySelector(".evidence-note");
  if (verdictCard && evidenceNote) evidenceNote.before(verdictCard);
  if (result.id) {
    const outcomeMarkup = `<section class="outcome-card"><div class="verdict-head"><span class="verdict-icon">↻</span><div><span class="argument-label">CLOSE THE LOOP</span><h3>What did you decide?</h3></div></div><p>Record your choice and whether the analysis helped. Your feedback improves your personal learning review.</p><label for="outcome-choice">Your choice</label><input id="outcome-choice" maxlength="100" value="${escapeHtml(result.outcome?.choice ?? "")}" placeholder="e.g. I accepted the offer"><label for="outcome-notes">What happened? <span>Optional</span></label><textarea id="outcome-notes" maxlength="2000" rows="2" placeholder="Add an update now, or come back after the decision plays out.">${escapeHtml(result.outcome?.notes ?? "")}</textarea><div class="outcome-ratings"><label for="outcome-usefulness">Did this analysis help?<select id="outcome-usefulness"><option value="">Skip for now</option><option value="yes" ${result.outcome?.usefulness === "yes" ? "selected" : ""}>Yes</option><option value="partly" ${result.outcome?.usefulness === "partly" ? "selected" : ""}>Partly</option><option value="no" ${result.outcome?.usefulness === "no" ? "selected" : ""}>No</option></select></label><label for="outcome-source-trust">Trust in the evidence<select id="outcome-source-trust"><option value="">Skip for now</option>${[1, 2, 3, 4, 5].map((value) => `<option value="${value}" ${result.outcome?.source_trust === value ? "selected" : ""}>${value} / 5</option>`).join("")}</select></label></div><div class="outcome-actions"><button class="secondary-button" id="save-outcome">Save outcome</button><span id="outcome-status" role="status">${result.outcome?.updated_at ? "Saved to this decision" : ""}</span></div></section>`;
    results.querySelector(".verdict-card")?.insertAdjacentHTML("afterend", outcomeMarkup);
    $("#save-outcome").addEventListener("click", async () => {
      const choice = ($("#outcome-choice") as HTMLInputElement).value.trim();
      const notes = ($("#outcome-notes") as HTMLTextAreaElement).value.trim();
      const usefulness = ($("#outcome-usefulness") as HTMLSelectElement).value;
      const trustValue = ($("#outcome-source-trust") as HTMLSelectElement).value;
      const status = $("#outcome-status");
      if (!choice) {
        status.textContent = "Enter the choice you made first.";
        return;
      }
      const button = $("#save-outcome") as HTMLButtonElement;
      button.disabled = true;
      status.textContent = "Saving…";
      try {
        const saved = await apiRequest<{ outcome: NonNullable<DebateResult["outcome"]> }>(
          `/api/decisions/${result.id}/outcome`,
          { method: "PATCH", body: JSON.stringify({ choice, notes, usefulness, source_trust: trustValue ? Number(trustValue) : null }) },
        );
        const previouslyRecorded = Boolean(result.outcome?.choice);
        result.outcome = saved.outcome;
        if (!previouslyRecorded && saved.outcome.choice) historyOutcomes += 1;
        history = history.map((item) =>
          item.id === result.id ? { ...item, outcome: saved.outcome } : item,
        );
        status.textContent = "Saved to this decision";
      } catch (cause) {
        status.textContent = cause instanceof Error ? cause.message : "Could not save this outcome.";
      } finally {
        button.disabled = false;
      }
    });
  }
  const decisionNotes = [
    (result.options?.length ?? 0) >= 2
      ? `<div class="option-comparison"><span class="argument-label">USER-PROVIDED OPTIONS</span><div class="option-paths">${result.options!.map((option, index) => `<span>${escapeHtml(option)}</span>${index < result.options!.length - 1 ? "<b>OR</b>" : ""}`).join("")}</div></div>`
      : "",
    result.mind_changer
      ? `<div class="mind-changer-note"><span class="note-mark">↗</span><div><span class="argument-label">USER-PROVIDED DECISION TEST</span><p>If this changes, revisit the call: <strong>${escapeHtml(result.mind_changer)}</strong></p></div></div>`
      : "",
    result.context
      ? `<div class="mind-changer-note"><span class="note-mark">◎</span><div><span class="argument-label">USER-PROVIDED CONTEXT</span><p>${escapeHtml(result.context)}</p></div></div>`
      : "",
    result.image_analysis
      ? `<div class="image-analysis-note"><span class="note-mark">▧</span><div><span class="argument-label">AI-GENERATED VISUAL INTERPRETATION${result.image_name ? ` · ${escapeHtml(result.image_name)}` : ""}</span><div class="verdict-copy">${formatText(result.image_analysis, result.sources?.length ?? 0)}</div><small>The image was analyzed by AI. Verify important details against the original.</small></div></div>`
      : "",
    result.criteria.length
      ? `<div class="mind-changer-note"><span class="note-mark">≋</span><div><span class="argument-label">USER-SET PRIORITIES</span><p>${result.criteria.map((item) => `${escapeHtml(item)} · ${result.weights?.[item] === 3 ? "highest" : result.weights?.[item] === 1 ? "lower" : "normal"}`).join(" &nbsp; / &nbsp; ")}</p></div></div>`
      : "",
  ].join("");
  results
    .querySelector(".result-heading")
    ?.insertAdjacentHTML(
      "afterend",
      `<div class="decision-notes">${decisionNotes}</div>`,
    );
  if (result.framing) {
    results.querySelector(".decision-notes")?.insertAdjacentHTML(
      "afterend",
      `<section class="framing-card"><span class="argument-label">HOW THE CHOICE WAS FRAMED</span><div class="verdict-copy">${formatText(result.framing, result.sources?.length ?? 0)}</div><small>AI-generated framing — review the assumptions, unknowns, and suggested paths it surfaced.</small></section>`,
    );
  }
  if (result.scorecard?.length || result.change_triggers?.length || result.id) {
    const matrixOptions =
      result.comparison_options?.length
        ? result.comparison_options
        : result.options ?? [];
    const weightedTotals =
      result.weighted_totals ??
      calculateWeightedTotals(
        result.scorecard ?? [],
        matrixOptions,
        result.criteria,
        result.weights ?? {},
      );
    const scorecardHtml = result.scorecard?.length
      ? `<section class="scorecard-panel"><div class="verdict-head"><span class="verdict-icon">◒</span><div><span class="argument-label">ROUGH FIT ESTIMATES · NOT MEASUREMENTS</span><h3>Options × criteria</h3><p class="scorecard-note">Weighted totals exclude missing estimates. Coverage shows how many criteria have a score. Adjusting priorities below re-weights the same estimates — it does not change the underlying scores.</p></div><span class="confidence-badge">${escapeHtml(result.confidence ?? "Medium")} confidence</span></div>${!result.options?.length ? '<p class="scorecard-note">No options were entered, so these two broad comparison paths were inferred.</p>' : ""}<div class="table-scroll scorecard-table-wrap"><table class="scorecard-matrix"><thead><tr><th scope="col">Option</th>${result.criteria.map((criterion) => `<th scope="col">${escapeHtml(criterion)}</th>`).join("")}<th scope="col">Weighted total</th></tr></thead><tbody>${matrixOptions.map((option, optionIndex) => {
          const total = weightedTotals.find((item) => item.option === option);
          return `<tr data-score-option-index="${optionIndex}"><th scope="row">${escapeHtml(option)}</th>${result.criteria.map((criterion) => {
            const item = result.scorecard!.find((row) => row.option === option && row.criterion === criterion);
            const score = typeof item?.score === "number" ? Math.max(0, Math.min(5, item.score)) : null;
            const sourceCount = result.sources?.length ?? 0;
            const citedLinks = (item?.sources ?? [])
              .map((n) => Math.trunc(Number(n)))
              .filter((n) => n >= 1 && n <= sourceCount)
              .map((n) => `<a class="inline-citation" href="#source-${n}">[${n}]</a>`)
              .join(" ");
            const provenance = citedLinks
              ? `<p class="cell-sources">Cited sources: ${citedLinks}</p>`
              : `<p class="cell-sources cell-no-source">No source cited — reasoning or assumption.</p>`;
            return `<td class="scorecard-matrix-cell" data-fit="${score === null ? "missing" : score < 2 ? "low" : score < 4 ? "medium" : "high"}" data-label="${escapeHtml(criterion)}"><span>${score === null ? "—" : `${score.toFixed(1)} / 5`}</span>${score === null ? '<small class="cell-missing">No estimate</small>' : ""}${item?.reasoning || citedLinks ? `<details><summary>Why</summary><div>${item?.reasoning ? formatText(item.reasoning, sourceCount) : ""}${provenance}</div></details>` : ""}</td>`;
          }).join("")}<td class="scorecard-weighted-total" data-label="Weighted total" data-weighted-option="${optionIndex}"><strong>${total?.weighted_score == null ? "No estimate" : `${total.weighted_score.toFixed(2)} / 5`}</strong><small>${total?.scored_criteria ?? 0}/${total?.total_criteria ?? result.criteria.length} criteria</small></td></tr>`;
        }).join("")}</tbody></table></div></section>`
      : "";
    const triggersHtml = result.change_triggers?.length
      ? `<section class="change-triggers"><span class="argument-label">AI-GENERATED CHANGE TRIGGERS</span><ul>${result.change_triggers.map((trigger) => `<li>${escapeHtml(trigger)}</li>`).join("")}</ul></section>`
      : "";
    const scenarioHtml = result.id
      ? `<section class="scenario-panel"><div class="verdict-head"><span class="verdict-icon">⇄</span><div><span class="argument-label">SCENARIO SWITCHES</span><h3>What if the conditions changed?</h3></div></div><p>Change what matters or test a concrete assumption. The judge will reuse this evidence and explain whether the recommendation shifts.</p><div class="scenario-controls">${result.criteria.map((item) => `<label class="scenario-control"><span>${escapeHtml(item)}</span><input type="range" min="1" max="3" step="1" value="${result.weights?.[item] ?? 2}" data-scenario-weight="${escapeHtml(item)}"><span data-scenario-label="${escapeHtml(item)}">${result.weights?.[item] === 3 ? "Highest" : result.weights?.[item] === 1 ? "Lower" : "Normal"}</span></label>`).join("")}</div><label class="scenario-assumption-label" for="scenario-assumption">Test an assumption <span>Optional</span></label><input class="scenario-assumption" id="scenario-assumption" maxlength="1000" placeholder="e.g. Assume the start date slips by three months"><button class="secondary-button" id="run-scenario">Reassess this scenario</button><span id="scenario-status" role="status"></span><div id="scenario-result">${(result.scenarios ?? []).slice(-3).map((scenario) => `<article class="scenario-result"><span class="argument-label">${formatScenarioLabel(scenario) || "Saved scenario"}</span>${formatText(scenario.verdict, result.sources?.length ?? 0)}</article>`).join("")}</div></section>`
      : "";
    results.querySelector(".verdict-card")?.insertAdjacentHTML(
      "afterend",
      `<div class="decision-panels">${scorecardHtml}${triggersHtml}${scenarioHtml}</div>`,
    );
    results.querySelectorAll<HTMLInputElement>("[data-scenario-weight]").forEach((input) => {
      input.addEventListener("input", () => {
        const name = input.dataset.scenarioWeight;
        if (!name) return;
        const label = results.querySelector<HTMLElement>(`[data-scenario-label="${CSS.escape(name)}"]`);
        if (label) label.textContent = input.value === "3" ? "Highest" : input.value === "1" ? "Lower" : "Normal";
        updateWeightedTotals(results, result);
      });
    });
    results.querySelector("#run-scenario")?.addEventListener("click", async () => {
      const status = $("#scenario-status");
      const button = $("#run-scenario") as HTMLButtonElement;
      const changedWeights = Object.fromEntries(
        Array.from(results.querySelectorAll<HTMLInputElement>("[data-scenario-weight]"))
          .map((input) => [input.dataset.scenarioWeight!, Number(input.value)]),
      );
      const assumption = ($("#scenario-assumption") as HTMLInputElement).value.trim();
      button.disabled = true;
      status.textContent = "The judge is reweighing the same evidence…";
      try {
        const response = await apiRequest<{ scenario: NonNullable<DebateResult["scenarios"]>[number] }>(
          `/api/decisions/${result.id}/scenario`,
          { method: "POST", body: JSON.stringify({ weights: changedWeights, assumption }) },
        );
        result.scenarios = [...(result.scenarios ?? []), response.scenario];
        status.textContent = "Scenario saved with this decision.";
        $("#scenario-result").insertAdjacentHTML(
          "afterbegin",
          `<article class="scenario-result"><span class="argument-label">${formatScenarioLabel(response.scenario) || "Alternate scenario"}</span>${formatText(response.scenario.verdict, result.sources?.length ?? 0)}</article>`,
        );
      } catch (cause) {
        status.textContent = cause instanceof Error ? cause.message : "Could not reassess this scenario.";
      } finally {
        button.disabled = false;
      }
    });
  }
  const observatoryPaths = buildObservatoryPaths(result);
  if (observatoryPaths.length) {
    const observatoryAnchor =
      results.querySelector(".decision-panels") ??
      results.querySelector(".verdict-card");
    observatoryAnchor?.insertAdjacentHTML(
      "afterend",
      observatoryMarkup(observatoryPaths),
    );
  }
  const lifecycleAnchor =
    results.querySelector(".outcome-card") ??
    results.querySelector(".framing-card") ??
    results.querySelector(".decision-notes") ??
    results.querySelector(".verdict-card");
  lifecycleAnchor?.insertAdjacentHTML("afterend", lifecycleMarkup(result));
  bindLifecycle(result);
  attachTargetedReviews(result);
  const backLink = results.querySelector(".back-link");
  if (backLink) {
    const sections = [
      results.querySelector(".result-heading"),
      results.querySelector(".verdict-card"),
      results.querySelector(".decision-panels"),
      results.querySelector(".targeted-review"),
      results.querySelector(".observatory-map"),
      results.querySelector(".sources-card"),
      results.querySelector(".agent-workflow"),
      ...Array.from(results.querySelectorAll(".evidence-note")),
      results.querySelector(".decision-notes"),
      results.querySelector(".framing-card"),
      results.querySelector(".outcome-card"),
      results.querySelector(".lifecycle-card"),
      results.querySelector(".result-actions"),
    ].filter((section): section is HTMLElement => section instanceof HTMLElement);
    let previous: Element = backLink;
    for (const section of sections) {
      previous.after(section);
      previous = section;
    }
  }
  $("#back-to-form").addEventListener("click", () => {
    results.classList.add("hidden");
    card.classList.remove("hidden");
    $(".intro").classList.remove("hidden");
  });
  $("#another-decision").addEventListener("click", resetForm);
  if (result.id) {
    $("#delete-decision").addEventListener("click", async () => {
      if (
        !window.confirm(
          "Delete this decision, its outcome, and its scenarios? This cannot be undone.",
        )
      ) {
        return;
      }
      const button = $("#delete-decision") as HTMLButtonElement;
      const status = $("#delete-status");
      button.disabled = true;
      status.textContent = "Deleting…";
      try {
        await apiRequest(`/api/decisions/${result.id}`, { method: "DELETE" });
        history = history.filter((item) => item.id !== result.id);
        void loadHistory()
          .then(() => {
            if (!$("#history-view").classList.contains("hidden")) renderHistory();
          })
          .catch(() => {});
        resetForm();
      } catch (cause) {
        button.disabled = false;
        status.textContent =
          cause instanceof Error ? cause.message : "Could not delete this decision.";
      }
    });
  }
  $("#copy-result").addEventListener("click", async () => {
    const optionText =
      (result.options?.length ?? 0) >= 2
        ? `\n\nOPTIONS\n${result.options!.join(" vs. ")}`
        : "";
    const mindText = result.mind_changer
      ? `\n\nWHAT COULD CHANGE MY MIND\n${result.mind_changer}`
      : "";
    const contextText = result.context
      ? `\n\nMY CONTEXT\n${result.context}`
      : "";
    const priorityText = result.criteria
      .map((item) => `${item}: ${result.weights?.[item] === 3 ? "highest" : result.weights?.[item] === 1 ? "lower" : "normal"}`)
      .join("\n");
    const sourceList = (result.sources ?? [])
      .map((source, index) => `[${index + 1}] ${source.title} — ${source.url}`)
      .join("\n");
    await navigator.clipboard.writeText(
      `Decision: ${result.topic}${optionText}${mindText}${contextText}\n\nPRIORITIES\n${priorityText}${result.image_analysis ? `\n\nAI-GENERATED VISUAL INTERPRETATION${result.image_name ? ` (${result.image_name})` : ""}\n${result.image_analysis}` : ""}\n\nFOR\n${result.for}\n\nAGAINST\n${result.against}\n\nRED TEAM\n${result.red_team ?? ""}\n\nJUDGE\n${result.verdict}${sourceList ? `\n\nSOURCES\n${sourceList}` : ""}`,
    );
    $("#copy-result").textContent = "Copied ✓";
  });
  $("#download-brief").addEventListener("click", () => {
    const sourceText = (result.sources ?? []).map((source, index) => `[${index + 1}] ${source.title} — ${source.url}`).join("\n");
    const scoreText = (result.scorecard ?? []).map((item) => `### ${item.criterion} — ${item.score}/5\n${item.reasoning}`).join("\n\n");
    const scenarioText = (result.scenarios ?? []).map((item) => `## Alternate scenario: ${formatScenarioLabel(item)}\n${item.verdict}`).join("\n\n");
    const brief = [
      `# Decision brief: ${result.topic}`,
      result.options?.length ? `## Options\n${result.options.map((option) => `- ${option}`).join("\n")}` : "",
      `## Recommendation\n${result.verdict}`,
      `## Criterion scorecard (${result.confidence ?? "Medium"} confidence)\n${scoreText}`,
      result.change_triggers?.length ? `## What would change this view\n${result.change_triggers.map((trigger) => `- ${trigger}`).join("\n")}` : "",
      result.framing ? `## Framing agent\n${result.framing}` : "",
      result.research_review ? `## Researcher\n${result.research_review}` : "",
      `## Case for\n${result.for}`,
      `## Case against\n${result.against}`,
      result.red_team ? `## Red-team review\n${result.red_team}` : "",
      result.image_analysis ? `## Visual evidence (${result.image_name ?? "attached image"})\n${result.image_analysis}` : "",
      sourceText ? `## Sources\n${sourceText}` : "",
      scenarioText,
      result.outcome ? `## Outcome recorded\nChoice: ${result.outcome.choice}\n${result.outcome.notes ?? ""}` : "",
    ].filter(Boolean).join("\n\n");
    const blobUrl = URL.createObjectURL(new Blob([brief], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    const slug = result.topic.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "decision";
    link.href = blobUrl;
    link.download = `${slug}-decision-brief.md`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  });
}

function resetForm() {
  clearDraft();
  topicInput.value = "";
  optionsInput.value = "";
  mindChangerInput.value = "";
  decisionContextInput.value = "";
  $("#remove-image").click();
  $("#char-count").textContent = "0 / 1200";
  results.classList.add("hidden");
  card.classList.remove("hidden");
  $("#form-error").textContent = "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

type DecisionDraft = {
  topic: string;
  options: string;
  mindChanger: string;
  context: string;
  criteria: string[];
  weights: Record<string, number>;
};

function draftKey() {
  return activeUserId === null ? null : `counterpoint-draft:${activeUserId}`;
}

function saveDraft() {
  const key = draftKey();
  if (!key) return;
  const draft: DecisionDraft = {
    topic: topicInput.value,
    options: optionsInput.value,
    mindChanger: mindChangerInput.value,
    context: decisionContextInput.value,
    criteria,
    weights: criteriaWeights,
  };
  sessionStorage.setItem(key, JSON.stringify(draft));
}

function clearDraft() {
  const key = draftKey();
  if (key) sessionStorage.removeItem(key);
}

function restoreDraft() {
  const key = draftKey();
  if (!key) return;
  const stored = sessionStorage.getItem(key);
  if (!stored) return;
  try {
    const draft: unknown = JSON.parse(stored);
    if (!draft || typeof draft !== "object") return;
    const value = draft as Partial<DecisionDraft>;
    if (typeof value.topic === "string") topicInput.value = value.topic;
    if (typeof value.options === "string") optionsInput.value = value.options;
    if (typeof value.mindChanger === "string") mindChangerInput.value = value.mindChanger;
    if (typeof value.context === "string") decisionContextInput.value = value.context;
    if (Array.isArray(value.criteria)) {
      criteria = value.criteria.filter((item): item is string => typeof item === "string").slice(0, 8);
    }
    if (value.weights && typeof value.weights === "object") {
      criteriaWeights = Object.fromEntries(
        Object.entries(value.weights).filter(
          ([name, weight]) =>
            criteria.includes(name) &&
            typeof weight === "number" &&
            [1, 2, 3].includes(weight),
        ),
      );
    }
    $("#char-count").textContent = `${topicInput.value.length} / 1200`;
  } catch {
    sessionStorage.removeItem(key);
  }
}

const decisionTemplates: Record<
  string,
  { topic: string; options: string[]; mind: string; priorities?: string[] }
> = {
  career: {
    topic: "Should I accept a new job offer or stay in my current role?",
    options: ["Accept the new offer", "Stay in my current role"],
    mind: "What would make the new role worth the risk?",
    priorities: ["Financial impact", "Career growth"],
  },
  home: {
    topic: "Which city should I move to for the next chapter of my life?",
    options: ["Move to the new city", "Stay where I am"],
    mind: "What would my everyday life need to look like?",
    priorities: ["Lifestyle fit", "Financial impact"],
  },
  money: {
    topic: "Should I make this major purchase now or wait?",
    options: ["Buy now", "Wait and keep saving"],
    mind: "What price or financial cushion would make this feel right?",
    priorities: ["Financial impact", "Risk and uncertainty"],
  },
  work: {
    topic: "Which work priority should I focus on this quarter?",
    options: ["Focus on the biggest growth project", "Focus on fixing what's broken"],
    mind: "What would make me confident this is the right priority?",
    priorities: ["Career growth", "Risk and uncertainty"],
  },
  study: {
    topic: "Should I commit to this course of study, or keep my current path?",
    options: ["Enroll in the new course", "Stay on my current path"],
    mind: "What would make this learning worth the time and cost?",
    priorities: ["Career growth", "Lifestyle fit", "Financial impact"],
  },
  unsure: {
    topic: "I know I need to make a decision but I'm not sure what my real options are.",
    options: [],
    mind: "What options am I not seeing?",
    priorities: ["Risk and uncertainty", "Financial impact"],
  },
};
document
  .querySelectorAll<HTMLButtonElement>("[data-template]")
  .forEach((button) =>
    button.addEventListener("click", () => {
      const template = decisionTemplates[button.dataset.template ?? ""];
      if (!template) return;
      topicInput.value = template.topic;
      optionsInput.value = template.options.join("\n");
      mindChangerInput.value = template.mind;
      $("#char-count").textContent = `${topicInput.value.length} / 1200`;
      saveDraft();
      document
        .querySelectorAll("[data-template]")
        .forEach((item) => item.classList.remove("selected"));
      button.classList.add("selected");
      topicInput.focus();
      if (template.priorities) {
        criteria = [...template.priorities];
        criteriaWeights = Object.fromEntries(criteria.map((item) => [item, 2]));
        renderCriteria();
      }
      renderSetupPreview();
    }),
  );

const modeQuick = $("#setup-quick");
const modeFull = $("#setup-full");
const modeToggles = Array.from(
  document.querySelectorAll<HTMLButtonElement>('[data-mode]'),
);
let setupMode: "quick" | "full" = "quick";

function applySetupMode() {
  modeQuick.classList.toggle("hidden", setupMode !== "quick");
  modeFull.classList.toggle("hidden", setupMode !== "full");
  modeToggles.forEach((button) => {
    const active = button.dataset.mode === setupMode;
    button.classList.toggle("selected", active);
    button.setAttribute("aria-pressed", String(active));
  });
  saveDraft();
  renderSetupPreview();
}

modeToggles.forEach((button) => {
  button.addEventListener("click", () => {
    setupMode = (button.dataset.mode as "quick" | "full") ?? "quick";
    applySetupMode();
  });
});

const priorityChips = card.querySelector<HTMLElement>(".priority-chips")!;
const priorityChipLabels = [
  "Financial impact",
  "Career growth",
  "Lifestyle fit",
  "Risk and uncertainty",
  "Time commitment",
  "Relationships",
];

function renderPriorityChips() {
  priorityChips.innerHTML = priorityChipLabels
    .map(
      (label) =>
        `<button type="button" class="priority-chip" data-priority="${escapeHtml(
          label,
        )}">${escapeHtml(label)}</button>`,
    )
    .join("");
  priorityChips.querySelectorAll<HTMLButtonElement>(".priority-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const label = chip.dataset.priority!;
      if (!criteria.includes(label)) {
        criteria.push(label);
        criteriaWeights[label] = 2;
        renderCriteria();
        saveDraft();
      }
      chip.classList.add("added");
      chip.textContent = `${escapeHtml(label)} ✓`;
      setTimeout(() => {
        chip.classList.remove("added");
        chip.textContent = escapeHtml(label);
      }, 900);
    });
  });
}

const setupPreview = $("#setup-preview") as HTMLDivElement;
const previewTopic = $("#preview-topic") as HTMLDivElement;
const previewOptions = $("#preview-options") as HTMLDivElement;
const previewPriorities = $("#preview-priorities") as HTMLDivElement;
const previewMindSection = $("#preview-mind-section") as HTMLDivElement;
const previewMindChanger = $("#preview-mind-changer") as HTMLDivElement;
const previewContextSection = $("#preview-context-section") as HTMLDivElement;
const previewContext = $("#preview-context") as HTMLDivElement;
const previewImageSection = $("#preview-image-section") as HTMLDivElement;
const previewImage = $("#preview-image") as HTMLDivElement;
const previewEditBtn = $("#preview-edit") as HTMLButtonElement;

function renderSetupPreview() {
  previewTopic.textContent = topicInput.value.trim() || "Not set yet";
  previewOptions.innerHTML = optionsInput.value
    .split("\n")
    .map((option) => option.trim())
    .filter(Boolean)
    .map(
      (option) =>
        `<span class="preview-option">${escapeHtml(option)}</span>`,
    )
    .join("") || '<span class="preview-value-empty">No options set · compares proceeding vs. not proceeding</span>';
  previewPriorities.textContent =
    criteria.length > 0
      ? criteria
          .map(
            (item) =>
              `${escapeHtml(item)} (${
                criteriaWeights[item] === 3
                  ? "highest"
                  : criteriaWeights[item] === 1
                    ? "lower"
                    : "normal"
              })`,
          )
          .join(" · ")
      : "Not set yet";
  previewMindSection.classList.toggle("hidden", setupMode === "quick" || !mindChangerInput.value.trim());
  previewMindChanger.textContent = mindChangerInput.value.trim() || "Not set";
  previewContextSection.classList.toggle("hidden", setupMode === "quick" || !decisionContextInput.value.trim());
  previewContext.textContent = decisionContextInput.value.trim() || "Not set";
  const hasImage = decisionImageInput.files?.[0];
  previewImageSection.classList.toggle("hidden", !hasImage);
  previewImage.textContent = hasImage
    ? `${hasImage.name} · ${(hasImage.size / 1024 / 1024).toFixed(1)} MB`
    : "No image attached";
  setupPreview.classList.toggle("hidden", topicInput.value.trim().length < 12);
}

previewEditBtn.addEventListener("click", () => {
  topicInput.focus();
});

[topicInput, optionsInput, mindChangerInput, decisionContextInput].forEach(
  (input) => {
    input.addEventListener("input", () => {
      if (input === topicInput) {
        $("#char-count").textContent = `${topicInput.value.length} / 1200`;
      }
      saveDraft();
      renderSetupPreview();
    });
  },
);

decisionImageInput.addEventListener("change", () => {
  saveDraft();
  renderSetupPreview();
});
$("#remove-image").addEventListener("click", () => {
  renderSetupPreview();
});

document
  .querySelectorAll<HTMLButtonElement>("[data-auth-mode]")
  .forEach((tab) =>
    tab.addEventListener("click", () =>
      showAuth(tab.dataset.authMode as "login" | "signup"),
    ),
  );
$("#toggle-password").addEventListener("click", () => {
  const password = $("#auth-password") as HTMLInputElement;
  const confirmation = $("#auth-confirm-password") as HTMLInputElement;
  const shouldShow = password.type === "password";
  password.type = shouldShow ? "text" : "password";
  confirmation.type = shouldShow ? "text" : "password";
  $("#toggle-password").textContent = shouldShow ? "Hide" : "Show";
  $("#toggle-password").setAttribute(
    "aria-label",
    `${shouldShow ? "Hide" : "Show"} password`,
  );
});
$("#auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const email = ($("#auth-email") as HTMLInputElement).value.trim();
  const password = ($("#auth-password") as HTMLInputElement).value;
  const confirmPassword = $("#auth-confirm-password") as HTMLInputElement;
  if (authMode === "signup" && password !== confirmPassword.value) {
    $("#auth-error").textContent = "Those passwords don’t match yet.";
    confirmPassword.focus();
    return;
  }
  const button = $('#auth-form button[type="submit"]') as HTMLButtonElement;
  button.disabled = true;
  $("#auth-error").textContent = "";
  try {
    const data = await apiRequest<{ user: { id: number; email: string } }>(
      `/api/auth/${authMode === "login" ? "login" : "signup"}`,
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
    );
    form.reset();
    enterWorkspace(data.user);
  } catch (error) {
    $("#auth-error").textContent =
      error instanceof Error ? error.message : "Could not sign in.";
  } finally {
    button.disabled = false;
  }
});
$("#logout").addEventListener("click", async () => {
  try {
    await apiRequest("/api/auth/logout", { method: "POST" });
  } finally {
    history = [];
    historyTotal = 0;
    historyOutcomes = 0;
    historyPage = 0;
    updateHistoryCount();
    activeUserId = null;
    $(".app-shell").classList.add("hidden");
    showLanding();
  }
});
function showLanding() {
  $("#landing-view").classList.remove("hidden");
  $("#auth-view").classList.add("hidden");
  $(".app-shell").classList.add("hidden");
}

function showAuthView(mode: "login" | "signup") {
  showAuth(mode);
  $("#landing-view").classList.add("hidden");
  $("#auth-view").classList.remove("hidden");
  $(".app-shell").classList.add("hidden");
}

$("#try-sample")?.addEventListener("click", () => {
  ($("#sample-dialog") as HTMLDialogElement).showModal();
});

$("#start-my-decision")?.addEventListener("click", () => showAuthView("signup"));
$("#sign-in-link")?.addEventListener("click", (e) => {
  e.preventDefault();
  showAuthView("login");
});
$("#sample-to-auth")?.addEventListener("click", () => {
  ($("#sample-dialog") as HTMLDialogElement).close();
  showAuthView("signup");
});

async function exportAccountData() {
  const button = $("#export-data") as HTMLButtonElement;
  button.disabled = true;
  try {
    const data = await apiRequest<Record<string, unknown>>("/api/me/export");
    const blobUrl = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json;charset=utf-8",
      }),
    );
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = "counterpoint-export.json";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  } catch (cause) {
    $("#form-error").textContent =
      cause instanceof Error ? cause.message : "Could not export your data.";
  } finally {
    button.disabled = false;
  }
}

$("#export-data").addEventListener("click", () => void exportAccountData());
$("#mobile-export-data")?.addEventListener("click", () => {
  ($("#account-dialog") as HTMLDialogElement).close();
  void exportAccountData();
});

const passwordDialog = $("#password-dialog") as HTMLDialogElement;
$("#change-password").addEventListener("click", () => {
  ($("#password-form") as HTMLFormElement).reset();
  $("#password-error").textContent = "";
  passwordDialog.showModal();
});
$("#close-password-dialog").addEventListener("click", () => passwordDialog.close());
$("#cancel-password").addEventListener("click", () => passwordDialog.close());
$("#password-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const currentPassword = ($("#current-password") as HTMLInputElement).value;
  const newPassword = ($("#new-password") as HTMLInputElement).value;
  const confirmPassword = ($("#confirm-new-password") as HTMLInputElement).value;
  const error = $("#password-error");
  error.classList.remove("password-success");
  error.textContent = "";
  if (newPassword !== confirmPassword) {
    error.textContent = "The new passwords don’t match yet.";
    return;
  }
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  submit.disabled = true;
  try {
    await apiRequest("/api/auth/password", {
      method: "POST",
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    });
    error.classList.add("password-success");
    error.textContent = "Password updated. You can close this window.";
    form.reset();
  } catch (cause) {
    error.classList.remove("password-success");
    error.textContent =
      cause instanceof Error ? cause.message : "Could not update your password.";
  } finally {
    submit.disabled = false;
  }
});

async function deleteAccount() {
  if (
    !window.confirm(
      "Permanently delete your account, all saved decisions, outcomes, and scenarios? This cannot be undone.",
    )
  ) {
    return;
  }
  const button = $("#delete-account") as HTMLButtonElement;
  button.disabled = true;
  try {
    await apiRequest("/api/me", { method: "DELETE" });
    const draftKey = activeUserId === null ? null : `counterpoint-draft:${activeUserId}`;
    if (draftKey) sessionStorage.removeItem(draftKey);
    activeUserId = null;
    history = [];
    historyTotal = 0;
    historyOutcomes = 0;
    updateHistoryCount();
    $(".app-shell").classList.add("hidden");
    showLanding();
  } catch (cause) {
    button.disabled = false;
    $("#form-error").textContent =
      cause instanceof Error ? cause.message : "Could not delete your account.";
  }
}

$("#delete-account").addEventListener("click", () => void deleteAccount());
$("#mobile-delete-account")?.addEventListener("click", () => {
  ($("#account-dialog") as HTMLDialogElement).close();
  void deleteAccount();
});

const accountDialog = $("#account-dialog") as HTMLDialogElement;
$("#close-account-dialog")?.addEventListener("click", () => accountDialog.close());
$("#mobile-change-password")?.addEventListener("click", () => {
  accountDialog.close();
  $("#change-password").click();
});

interface FrameSuggestion {
  decision_frame: string;
  critical_unknowns: string[];
  research_angles: string[];
  suggested_options: string[];
}

$("#suggest-options").addEventListener("click", async () => {
  const errorEl = $("#frame-error");
  const resultsEl = $("#frame-results");
  const optionsEl = $("#frame-options") as HTMLTextAreaElement;
  errorEl.textContent = "";
  optionsEl.value = "";
  resultsEl.innerHTML = '<p class="scorecard-note">Thinking…</p>';
  (document.querySelector("#frame-dialog") as HTMLDialogElement).showModal();
  if (topicInput.value.trim().length < 12) {
    errorEl.textContent = "Describe your decision first — the framer needs a real question.";
    resultsEl.innerHTML = "";
    return;
  }
  try {
    const response = await fetch("/api/frame", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: topicInput.value.trim(),
        criteria,
        context: decisionContextInput.value.trim(),
        mind_changer: mindChangerInput.value.trim(),
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      errorEl.textContent = (data as { detail?: string }).detail || "The framing step failed. Please try again.";
      resultsEl.innerHTML = "";
      return;
    }
    const frame = data as FrameSuggestion;
    const listHtml = (items: string[]) => items.length ? `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : "";
    resultsEl.innerHTML = `
      ${frame.decision_frame ? `<div class="frame-section"><span class="argument-label">DECISION FRAME</span><p>${escapeHtml(frame.decision_frame)}</p></div>` : ""}
      ${frame.critical_unknowns.length ? `<div class="frame-section"><span class="argument-label">CRITICAL UNKNOWNS</span>${listHtml(frame.critical_unknowns)}</div>` : ""}
      ${frame.research_angles.length ? `<div class="frame-section"><span class="argument-label">RESEARCH ANGLES</span>${listHtml(frame.research_angles)}</div>` : ""}
    `;
    optionsEl.value = frame.suggested_options.join("\n");
    void loadQuota();
  } catch {
    errorEl.textContent = "Could not reach the server. Check your connection and try again.";
    resultsEl.innerHTML = "";
  }
});

const frameDialog = $("#frame-dialog") as HTMLDialogElement;
$("#close-frame-dialog")?.addEventListener("click", () => frameDialog.close());
$("#cancel-frame")?.addEventListener("click", () => frameDialog.close());
$("#use-frame-options")?.addEventListener("click", () => {
  const optionsEl = $("#frame-options") as HTMLTextAreaElement;
  if (optionsEl.value.trim()) {
    optionsInput.value = optionsEl.value.trim();
    saveDraft();
    renderSetupPreview();
  }
  frameDialog.close();
});

void apiRequest<{ user: { id: number; email: string } | null }>("/api/auth/me")
  .then((data) => {
    if (data.user) enterWorkspace(data.user);
    else showLanding();
  })
  .catch(() => {
    showLanding();
    $("#form-error").textContent = "The server is unavailable. Some features may be limited.";
  });
$("#new-decision").addEventListener("click", () => {
  showView("form");
  resetForm();
});
$("#show-history").addEventListener("click", () => showView("history"));
app.querySelectorAll<HTMLButtonElement>("[data-mobile-action]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.mobileAction === "history") $("#show-history").click();
    else if (button.dataset.mobileAction === "criteria") $("#edit-criteria").click();
    else if (button.dataset.mobileAction === "account") accountDialog.showModal();
    else $("#new-decision").click();
  });
});
$("#edit-criteria").addEventListener("click", () => {
  const criteriaInput = $("#criteria-input") as HTMLTextAreaElement;
  const criteriaDialog = $("#criteria-dialog") as HTMLDialogElement;
  criteriaInput.value = criteria.join("\n");
  criteriaDialog.showModal();
});
$("#save-criteria").addEventListener("click", (event) => {
  event.preventDefault();
  const criteriaInput = $("#criteria-input") as HTMLTextAreaElement;
  const criteriaDialog = $("#criteria-dialog") as HTMLDialogElement;
  criteria = criteriaInput.value
    .split("\n")
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 8);
  saveDraft();
  renderCriteria();
  criteriaDialog.close();
});
$("#how-it-works").addEventListener("click", () => {
  const helpDialog = $("#help-dialog") as HTMLDialogElement;
  helpDialog.showModal();
});
$("#start-debate").addEventListener("click", async () => {
  const topic = topicInput.value.trim();
  const options = optionsInput.value.split("\n").map((option) => option.trim()).filter(Boolean);
  const mind_changer = mindChangerInput.value.trim();
  const error = $("#form-error");
  error.textContent = "";
  if (topic.length < 12) {
    error.textContent =
      "Add a little more detail so both sides can make a useful case.";
    topicInput.focus();
    return;
  }
  if (!criteria.length) {
    error.textContent = "Add at least one decision criterion in the sidebar.";
    return;
  }
  if (options.length === 1) {
    error.textContent =
      "Add at least two options so the judge can compare them fairly, or leave the options blank.";
    optionsInput.focus();
    return;
  }
  if (options.length > 5) {
    error.textContent = "Compare up to five options at a time.";
    optionsInput.focus();
    return;
  }
  if (new Set(options.map((option) => option.toLocaleLowerCase())).size !== options.length) {
    error.textContent = "Each option should be distinct.";
    optionsInput.focus();
    return;
  }
  card.classList.add("hidden");
  $(".intro").classList.add("hidden");
  loading.classList.remove("hidden");
  results.classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
  const attachedImage = decisionImageInput.files?.[0];
  const stages = new Map<string, StageEvent["status"]>();
  renderLiveStages(stages, Boolean(attachedImage));
  $("#loading-step").textContent = "Connecting to the analysis service…";
  const controller = new AbortController();
  activeAnalysisController = controller;
  const slowTimer = window.setTimeout(() => {
    $("#loading-step").textContent =
      "Still working — the coordinated analysis can take a minute or two. You can keep waiting or cancel.";
  }, 30000);
  try {
    const imageData = attachedImage ? await fileAsBase64(attachedImage) : null;
    const response = await fetch("/api/debate?stream=true", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        topic,
        criteria,
        options,
        mind_changer,
        context: decisionContextInput.value.trim(),
        weights: criteriaWeights,
        image_data: imageData,
        image_mime: attachedImage?.type ?? null,
        image_name: attachedImage?.name ?? null,
      }),
    });
    const data = await readWorkflowResponse(response, (event) => {
      stages.set(event.stage, event.status);
      renderLiveStages(stages, Boolean(attachedImage));
      if (event.status === "running") $("#loading-step").textContent = stageLabels[event.stage] + " in progress.";
    });
    displayResult({
      id: data.id,
      created_at: data.created_at,
      topic,
      criteria,
      options: data.options ?? options,
      mind_changer: data.mind_changer ?? mind_changer,
      context: data.context ?? decisionContextInput.value.trim(),
      weights: data.weights ?? criteriaWeights,
      analysis: data.analysis,
      red_team: data.red_team,
      image_analysis: data.image_analysis,
      image_name: data.image_name,
      framing: data.framing,
      research_review: data.research_review,
      scorecard: data.scorecard,
      comparison_options: data.comparison_options,
      confidence: data.confidence,
      change_triggers: data.change_triggers,
      scenarios: data.scenarios ?? [],
      outcome: data.outcome,
      for: data.for,
      against: data.against,
      verdict: data.verdict,
      sources: data.sources,
    });
  } catch (cause) {
    card.classList.remove("hidden");
    $(".intro").classList.remove("hidden");
    const aborted = (cause as { name?: string } | null)?.name === "AbortError";
    if (!aborted) {
      error.textContent =
        cause instanceof Error
          ? cause.message
          : "Something went wrong. Please try again.";
    }
  } finally {
    window.clearTimeout(slowTimer);
    activeAnalysisController = null;
    loading.classList.add("hidden");
    void loadQuota();
  }
});

$("#cancel-analysis").addEventListener("click", () => {
  activeAnalysisController?.abort();
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "n") {
    event.preventDefault();
    resetForm();
    showView("form");
  }
  if (event.key === "Escape")
    document
      .querySelectorAll("dialog[open]")
      .forEach((dialog) => (dialog as HTMLDialogElement).close());
});

renderCriteria();
applySetupMode();
renderPriorityChips();
updateHistoryCount();
