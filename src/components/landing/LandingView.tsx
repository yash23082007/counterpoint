import { useState } from "react";
import heroImage from "../../assets/landing-hero.png";
import { ThemeToggle } from "../common/ThemeToggle";
import {
  sampleDebate,
  sampleRecommendation,
  sampleScorecard,
  sampleTopic,
  sampleTriggers,
  workflowStages,
} from "../../data/sampleBrief";
import "../../styles/public.css";

interface LandingViewProps {
  onSignIn: () => void;
  onStartDecision: () => void;
  onExploreSample: () => void;
}

function FulcrumMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <line x1="14" y1="3" x2="14" y2="25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M4 10C7.5 10 10.5 14 14 14C17.5 14 20.5 10 24 10"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M4 18C7.5 18 10.5 14 14 14C17.5 14 20.5 18 24 18"
        stroke="currentColor"
        strokeWidth="1.25"
        opacity="0.55"
      />
      <circle cx="14" cy="14" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function FulcrumLogo({ onClick }: { onClick?: () => void }) {
  return (
    <a
      href="#top"
      className="pub-brand"
      onClick={(e) => {
        e.preventDefault();
        onClick?.();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
    >
      <FulcrumMark className="pub-brand-mark" />
      <span>Counterpoint</span>
    </a>
  );
}

const epistemicLegend = [
  { label: "Evidence", detail: "Verified web citations & primary data" },
  { label: "Interpretation", detail: "Advocate & opposition synthesis" },
  { label: "Model judgement", detail: "Tentative fit estimate & triggers" },
  { label: "User preferences", detail: "Your weights & personal constraints" },
];

export function LandingView({
  onSignIn,
  onStartDecision,
  onExploreSample,
}: LandingViewProps) {
  const [tab, setTab] = useState<"score" | "debate" | "triggers">("score");
  const [overlayOpen, setOverlayOpen] = useState(false);

  return (
    <div className="pub-shell" id="top">
      <header className="pub-header">
        <FulcrumLogo />
        <nav className="pub-nav" aria-label="Primary">
          <a href="#sample-brief">Sample brief</a>
          <a href="#workflow">Workflow</a>
          <a href="#trust">Methodology</a>
        </nav>
        <div className="pub-header-actions">
          <ThemeToggle className="pub-theme" />
          <button type="button" className="pub-link" onClick={onSignIn}>
            Sign in
          </button>
          <button type="button" className="pub-btn pub-btn-primary" onClick={onStartDecision}>
            Start a decision
          </button>
        </div>
      </header>

      <main>
        <section className="pub-hero">
          <div className="pub-hero-copy">
            <div className="pub-eyebrow">
              <span className="pub-eyebrow-rule" aria-hidden="true" />
              <span>Counterpoint — Evidence-led decision studio</span>
            </div>
            <h1 className="pub-display">
              Think beyond the <em>obvious</em>.
            </h1>
            <p className="pub-lede">
              Challenge assumptions. Examine the evidence. Make decisions you
              can stand behind. Counterpoint pairs live web research with
              opposing advocacy, red-team critique, and personally weighted
              scorecards.
            </p>
            <div className="pub-hero-actions">
              <button
                type="button"
                className="pub-btn pub-btn-primary"
                onClick={onStartDecision}
              >
                <span>Start a decision</span>
                <span aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                className="pub-btn pub-btn-ghost"
                onClick={onExploreSample}
              >
                Explore an example
              </button>
            </div>
            <div className="pub-trust-row">
              {[
                ["2–5 options", "Structured comparison"],
                ["Verified links", "Provenance-checked"],
                ["Outcome loop", "Revisit & learn"],
              ].map(([k, v]) => (
                <div key={k} className="pub-trust-item">
                  <span className="pub-trust-key">{k}</span>
                  <span className="pub-trust-val">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <figure className="pub-hero-figure">
            <img
              src={heroImage}
              alt="Precision brass balance scale and linen dossier on warm travertine stone"
            />
            <svg
              className="pub-hero-overlay"
              viewBox="0 0 400 320"
              aria-hidden="true"
              preserveAspectRatio="none"
            >
              <line x1="24" y1="24" x2="376" y2="24" stroke="#FAF8F4" strokeOpacity="0.55" strokeWidth="1" />
              <line x1="200" y1="24" x2="200" y2="296" stroke="#FAF8F4" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx="200" cy="148" r="46" fill="none" stroke="#FAF8F4" strokeOpacity="0.5" strokeWidth="1" strokeDasharray="6 4" />
              <line x1="112" y1="148" x2="288" y2="148" stroke="#8C2323" strokeOpacity="0.85" strokeWidth="1.5" />
              <circle cx="112" cy="148" r="4" fill="#8C2323" />
              <circle cx="288" cy="148" r="4" fill="#2B5B47" />
              <circle cx="200" cy="148" r="30" fill="none" stroke="#8C2323" strokeOpacity="0.75" strokeWidth="1.2" />
            </svg>
            <figcaption className="pub-hero-caption">
              <span>Opposing perspectives, weighed</span>
              <button type="button" onClick={() => setOverlayOpen(true)}>
                <span aria-hidden="true">◈</span>
                <span>7-stage overlay</span>
              </button>
            </figcaption>
          </figure>
        </section>

        <section className="pub-section" id="sample-brief">
          <div className="pub-section-head">
            <div>
              <span className="pub-label">Illustrative brief · Sample analysis</span>
              <h2 className="pub-headline">{sampleTopic}</h2>
            </div>
            <span className="pub-tag">Illustrative sample · not verified personal advice</span>
          </div>

          <div className="pub-legend">
            {epistemicLegend.map((item) => (
              <div key={item.label} className="pub-legend-item">
                <span className="pub-legend-label">{item.label}</span>
                <span className="pub-legend-detail">{item.detail}</span>
              </div>
            ))}
          </div>

          <div className="pub-tabs-card">
            <div className="pub-tabs" role="tablist" aria-label="Sample brief sections">
              {(
                [
                  ["score", "Comparative scorecard"],
                  ["debate", "Opposing arguments"],
                  ["triggers", "Change triggers"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  className={tab === key ? "is-active" : ""}
                  onClick={() => setTab(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === "score" && (
              <div className="pub-tab-panel" role="tabpanel">
                <div className="pub-score-table-wrap">
                  <table className="pub-score-table">
                    <thead>
                      <tr>
                        <th>Criterion</th>
                        <th>Weight</th>
                        {sampleScorecard.criteria.map((c) => (
                          <th key={c}>{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sampleScorecard.rows.map((row) => (
                        <tr key={row.criterion}>
                          <td>{row.criterion}</td>
                          <td className="pub-num">{row.weight}</td>
                          {row.scores.map((score, i) => (
                            <td key={i} className="pub-num">
                              {score.toFixed(1)} / 5.0
                            </td>
                          ))}
                        </tr>
                      ))}
                      <tr className="pub-score-total">
                        <td>Weighted total</td>
                        <td className="pub-num">100%</td>
                        {sampleScorecard.totals.map((t, i) => (
                          <td key={i} className="pub-num">
                            {t} / 5.00
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
                <aside className="pub-verdict-card">
                  <span className="pub-verdict-tag">
                    Model judgement · {sampleRecommendation.confidenceLabel} confidence
                  </span>
                  <h3>{sampleRecommendation.headline}</h3>
                  <p>{sampleRecommendation.rationale}</p>
                </aside>
              </div>
            )}

            {tab === "debate" && (
              <div className="pub-tab-panel pub-debate-grid">
                <div className="pub-arg-card pub-arg-for">
                  <span className="pub-arg-label">Case for entering the workforce</span>
                  <p>{sampleDebate.forWorkforce}</p>
                </div>
                <div className="pub-arg-card pub-arg-against">
                  <span className="pub-arg-label">Case against & red-team blind spot</span>
                  <p>{sampleDebate.againstWorkforce}</p>
                </div>
              </div>
            )}

            {tab === "triggers" && (
              <div className="pub-tab-panel">
                <span className="pub-arg-label">Conditions that would flip this recommendation</span>
                <p className="pub-trigger-text">{sampleTriggers}</p>
              </div>
            )}

            <div className="pub-tabs-footer">
              <button type="button" className="pub-link" onClick={onExploreSample}>
                Read the full sample brief →
              </button>
            </div>
          </div>
        </section>

        <section className="pub-section" id="workflow">
          <div className="pub-section-head">
            <div>
              <span className="pub-label">Transparent investigation</span>
              <h2 className="pub-headline">Seven deliberate stages per decision</h2>
            </div>
            <p className="pub-section-note">
              Every stage streams live progress and separates raw web evidence
              from opposing arguments and your personal weights.
            </p>
          </div>
          <div className="pub-stages">
            {workflowStages.map((stage) => (
              <div key={stage.n} className="pub-stage">
                <span className="pub-stage-n">{stage.n}</span>
                <h3>{stage.name}</h3>
                <p>{stage.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="pub-section pub-trust-section" id="trust">
          <div>
            <span className="pub-label">Intellectual honesty</span>
            <h2 className="pub-headline">
              Built to challenge your thinking, never to flatter it.
            </h2>
            <p className="pub-section-note">
              Personal context is never sent to web search. Citation provenance
              flags unverified links automatically, and outcome reviews measure
              what actually happened in your real life — not synthetic accuracy.
            </p>
          </div>
          <div className="pub-cta-card">
            <h3>Ready to test a real decision?</h3>
            <p>Frame 2–5 options in minutes, inspect verified sources, and revisit your outcome later.</p>
            <div className="pub-cta-actions">
              <button type="button" className="pub-btn pub-btn-primary" onClick={onStartDecision}>
                Start a decision
              </button>
              <button type="button" className="pub-btn pub-btn-ghost" onClick={onExploreSample}>
                Read sample brief
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="pub-footer">
        <span>Counterpoint — The Art of Better Decisions</span>
        <span>Private context is never searched · Export or delete your data anytime</span>
      </footer>

      {overlayOpen && (
        <div
          className="pub-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pub-overlay-title"
          onClick={() => setOverlayOpen(false)}
        >
          <div className="pub-overlay-card" onClick={(e) => e.stopPropagation()}>
            <div className="pub-overlay-head">
              <div>
                <span className="pub-label">Stage 3 → 4 · Advocacy vs. Opposition</span>
                <h2 id="pub-overlay-title">How Counterpoint Weighs a Decision</h2>
              </div>
              <button type="button" className="pub-btn pub-btn-ghost" onClick={() => setOverlayOpen(false)}>
                Close
              </button>
            </div>
            <svg viewBox="0 0 320 88" fill="none" aria-hidden="true" className="pub-overlay-svg">
              <line x1="160" y1="8" x2="160" y2="80" stroke="var(--line)" strokeWidth="1.25" />
              <path d="M12 44 C 65 18, 110 70, 160 44 C 210 18, 255 70, 308 44" stroke="var(--green)" strokeWidth="1.5" strokeOpacity="0.6" />
              <path d="M12 44 C 65 70, 110 18, 160 44 C 210 70, 255 18, 308 44" stroke="var(--primary)" strokeWidth="1.5" strokeOpacity="0.75" />
              <circle cx="160" cy="44" r="4" fill="var(--primary)" />
            </svg>
            <div className="pub-overlay-cols">
              <div>
                <span className="pub-legend-label">Advocacy pass</span>
                <p>Builds the strongest evidence-backed case for every option before scoring.</p>
              </div>
              <div>
                <span className="pub-legend-label">Opposition & red-team</span>
                <p>Stress-tests weak assumptions, hidden costs, and failure triggers.</p>
              </div>
            </div>
            <div className="pub-overlay-foot">
              <span>7 deliberate stages · No fabricated percentages</span>
              <button type="button" className="pub-btn pub-btn-primary" onClick={onStartDecision}>
                Start a decision <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
