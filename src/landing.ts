import { escapeHtml, formatText } from "./renderText";

export type SampleBrief = {
  topic: string;
  verdict: string;
  for: string;
  against: string;
  red_team: string;
  criteria: string[];
  options: string[];
  weighted_totals: { option: string; weighted_score: number; scored_criteria: number; total_criteria: number }[];
};

export const sampleBriefData: SampleBrief = {
  topic: "Should I accept a promotion that requires moving to a higher cost-of-living city?",
  verdict: "For this hypothetical example, neither path is automatically best. Before accepting, compare the written role scope, your budget after moving, and the support you would have nearby. There is not enough personal or verified information here for a real recommendation.",
  for: "The role could offer broader responsibility and useful experience if it includes real authority, support, and a clear path for growth.",
  against: "Moving may add costs and disrupt routines or support networks. The actual compensation, housing costs, commute, and relocation assistance are unknown.",
  red_team: "A new title is not proof of career growth. Confirm the role's decision-making authority, manager expectations, success measures, and relocation support before comparing options.",
  criteria: ["Career growth", "Financial impact", "Lifestyle fit", "Risk"],
  options: ["Accept promotion", "Stay in current role"],
  weighted_totals: [
    { option: "Accept promotion", weighted_score: 3.6, scored_criteria: 4, total_criteria: 4 },
    { option: "Stay in current role", weighted_score: 3.4, scored_criteria: 4, total_criteria: 4 },
  ]
};

export function landingMarkup() {
  return `
    <section class="landing-view" id="landing-view">
      <div class="landing-hero">
        <button type="button" class="theme-toggle landing-theme-toggle" aria-label="Switch to light theme" title="Switch to light theme">☼ Light</button>
        <div class="brand landing-brand"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4.5 7.5h13m0 0-3-3m3 3-3 3M19.5 16.5h-13m0 0 3-3m-3 3 3 3"/></svg></span><span>Counterpoint</span></div>
        <div class="eyebrow"><span class="pulse"></span> EVIDENCE-LED DECISION LAB</div>
        <h1 class="landing-title">Make the hard choice<br>with the <em>trade-offs in view.</em></h1>
        <p class="landing-intro">Put a consequential decision on trial. Compare real options, inspect evidence, challenge assumptions, and learn from the outcome.</p>
        <div class="landing-actions">
          <button class="start-button" id="try-sample">
            <span class="button-copy">Try a sample</span>
            <span class="button-arrow">→</span>
          </button>
          <button class="secondary-button" id="start-my-decision">Start my decision</button>
        </div>
        <div class="landing-links">
          Already have an account? <a href="#" id="sign-in-link">Sign in</a>
        </div>
      </div>

      <div class="landing-features">
        <div class="feature-card">
          <h3>Inspect the evidence</h3>
          <p>Review retrieved sources and their caveats. Check important claims before relying on them.</p>
        </div>
        <div class="feature-card">
          <h3>Visible disagreement</h3>
          <p>A red-team review looks for blind spots and challenges both sides of the argument.</p>
        </div>
        <div class="feature-card">
          <h3>Stress-test scenarios</h3>
          <p>See how your priorities change the recommendation with a weighted scorecard.</p>
        </div>
      </div>

      <footer class="landing-footer">
        <details class="landing-disclosure">
          <summary>How the analysis works</summary>
          <div class="disclosure-content">
            <p>Counterpoint coordinates specialized model roles to frame a choice, review evidence, compare arguments, challenge assumptions, and weigh your criteria. The researcher can request one additional search on a selected criterion. You review the brief and make the final decision. AI can be wrong; verify important facts.</p>
          </div>
        </details>
        <details class="landing-disclosure">
          <summary>Privacy and your data</summary>
          <div class="disclosure-content">
            <p>Your decision topic and criteria are sent to a web-search provider; decision details and personal context are sent to AI providers. Saved analyses and outcome notes are stored in your account. Review the in-app notice before submitting a decision, and do not enter information you are not comfortable sharing with these providers.</p>
          </div>
        </details>
        <div class="footer-bottom">
          <span>Counterpoint</span>
          <span>Free to use · Account required for personal decisions</span>
        </div>
      </footer>
    </section>
  `;
}

export function sampleBriefMarkup(data: SampleBrief) {
  return `
    <div class="sample-brief">
      <div class="sample-label">ILLUSTRATIVE SAMPLE BRIEF · HYPOTHETICAL EXAMPLE</div>
      <header class="sample-header">
        <div class="eyebrow">DECISION ANALYSIS</div>
        <h2 id="sample-brief-title">${escapeHtml(data.topic)}</h2>
      </header>

      <p class="sample-disclaimer">This scenario and its example scores are invented to demonstrate the interface. No live research was run, and this is not a personalized recommendation.</p>

      <section class="sample-options">
        <h3>Options being compared</h3>
        <ul>${data.options.map((option) => `<li>${escapeHtml(option)}</li>`).join("")}</ul>
        <p><strong>Example priorities:</strong> ${data.criteria.map(escapeHtml).join(" · ")}</p>
      </section>

      <div class="verdict-card sample-verdict">
        <div class="verdict-head">
          <h3>Illustrative takeaway</h3>
        </div>
        <div class="verdict-copy">${formatText(data.verdict)}</div>
      </div>

      <div class="decision-panels">
        <div class="scorecard-panel">
          <div class="verdict-head"><h3>Example scorecard</h3></div>
          <p class="sample-score-note">Invented scores for demonstration only; not calculated from evidence.</p>
          <div class="scorecard-list">
            ${data.weighted_totals.map((total, i) => `
              <div class="scorecard-item">
                <div class="scorecard-title">
                  <strong>${escapeHtml(total.option)}</strong>
                  <span>${total.weighted_score.toFixed(2)} / 5</span>
                </div>
                <div class="score-track"><i style="width: ${total.weighted_score * 20}%" class="dot-${i}"></i></div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="agent-note">
          <div class="verdict-head"><h3>Red Team Review</h3></div>
          <div><div>${formatText(data.red_team)}</div></div>
        </div>
      </div>

      <div class="card-divider"></div>

      <div class="argument-head"><h3>Example arguments</h3></div>
      <div class="argument-grid">
        <div class="argument-card argument-for">
          <div class="argument-label">Advocate For</div>
          <div class="argument-copy">${formatText(data.for)}</div>
        </div>
        <div class="argument-card argument-against">
          <div class="argument-label">Advocate Against</div>
          <div class="argument-copy">${formatText(data.against)}</div>
        </div>
      </div>

      <div class="card-divider"></div>
      <div class="evidence-note"><span>ⓘ</span><p><strong>No live research was run for this sample.</strong> In a real analysis, retrieved source links and caveats are shown so you can check them.</p></div>

      <div class="sample-actions">
        <p>Like the format? Create a free account to run your own decision.</p>
        <button type="button" class="start-button" id="sample-to-auth">Create my free account</button>
      </div>
    </div>
  `;
}
