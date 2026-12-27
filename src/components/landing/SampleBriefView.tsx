import heroImage from "../../assets/landing-hero.png";
import { ThemeToggle } from "../common/ThemeToggle";
import { FulcrumLogo } from "./LandingView";
import {
  sampleArguments,
  sampleContext,
  sampleOptions,
  sampleRecommendation,
  sampleRisks,
  sampleScorecard,
  sampleTopic,
} from "../../data/sampleBrief";
import "../../styles/public.css";

interface SampleBriefViewProps {
  onBack: () => void;
  onStartDecision: () => void;
  onSignIn: () => void;
}

export function SampleBriefView({
  onBack,
  onStartDecision,
  onSignIn,
}: SampleBriefViewProps) {
  return (
    <div className="pub-shell pub-sample">
      <header className="pub-header">
        <FulcrumLogo onClick={onBack} />
        <div className="pub-header-actions">
          <ThemeToggle className="pub-theme" />
          <button type="button" className="pub-link" onClick={onSignIn}>
            Sign in
          </button>
          <button
            type="button"
            className="pub-btn pub-btn-primary"
            onClick={onStartDecision}
          >
            Start your own decision
          </button>
        </div>
      </header>

      <main className="pub-sample-main">
        <button type="button" className="pub-link pub-back" onClick={onBack}>
          ← Back to overview
        </button>

        <div className="pub-info-banner" role="note">
          <span aria-hidden="true">ⓘ</span>
          <p>
            Illustrative sample decision brief — not verified personal,
            financial, or career advice.
          </p>
          <span className="pub-mono">Sample ID: cp_sample_msc_02</span>
        </div>

        <div className="pub-sample-grid">
          <div className="pub-sample-main-col">
            <section className="pub-card">
              <span className="pub-label">Sample decision question</span>
              <h1 className="pub-headline">{sampleTopic}</h1>
              <p className="pub-card-note">
                Context assumed for this sample: {sampleContext}
              </p>
            </section>

            <section className="pub-card pub-rec-card">
              <div className="pub-rec-head">
                <span className="pub-label">Model recommendation</span>
                <span className="pub-confidence">
                  Estimated confidence: {sampleRecommendation.confidence} (
                  {sampleRecommendation.confidenceLabel})
                </span>
              </div>
              <h2 className="pub-serif-title">{sampleRecommendation.headline}</h2>
              <p>{sampleRecommendation.rationale}</p>
              <div className="pub-triggers-box">
                <span className="pub-legend-label">
                  Conditions that could change this recommendation
                </span>
                <ul>
                  {sampleRecommendation.triggers.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <p className="pub-uncertainty">
                  Uncertainty note: {sampleRecommendation.uncertainty}
                </p>
              </div>
            </section>

            <section className="pub-card">
              <span className="pub-label">Competing options evaluated</span>
              <div className="pub-options">
                {sampleOptions.map((opt) => (
                  <div key={opt.letter} className="pub-option">
                    <div className="pub-option-head">
                      <span className="pub-option-letter">Option {opt.letter}</span>
                      <span className="pub-option-score pub-num">
                        {opt.score} / 5.00
                      </span>
                    </div>
                    <h3>{opt.name}</h3>
                    <p>{opt.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="pub-card">
              <span className="pub-label">Arguments for and against</span>
              <div className="pub-debate-grid">
                <div className="pub-arg-card pub-arg-for">
                  <span className="pub-arg-label">{sampleArguments.for.title}</span>
                  <p>{sampleArguments.for.body}</p>
                </div>
                <div className="pub-arg-card pub-arg-against">
                  <span className="pub-arg-label">{sampleArguments.against.title}</span>
                  <p>{sampleArguments.against.body}</p>
                </div>
              </div>
            </section>

            <section className="pub-card">
              <span className="pub-label">Major risks & key evidence</span>
              <div className="pub-risks">
                {sampleRisks.map((risk) => (
                  <div key={risk.title} className="pub-risk">
                    <strong>{risk.title}:</strong> {risk.body}
                  </div>
                ))}
              </div>
            </section>

            <section className="pub-card">
              <div className="pub-rec-head">
                <span className="pub-label">Comparative scorecard</span>
                <span className="pub-tag">0.0 – 5.0 fit scale</span>
              </div>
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
                            {score.toFixed(1)}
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
            </section>
          </div>

          <aside className="pub-sample-side">
            <div className="pub-side-card">
              <img src={heroImage} alt="" className="pub-side-img" />
              <div className="pub-side-body">
                <span className="pub-label">Evidence legend</span>
                <p>
                  Scores reflect model judgement over the illustrative criteria
                  shown — they are not verified facts about your situation.
                </p>
              </div>
            </div>
            <div className="pub-side-card pub-cta-card">
              <h3>Your decision deserves the same rigor.</h3>
              <p>
                Counterpoint runs this seven-stage workflow on your real
                options with live, provenance-checked sources.
              </p>
              <button
                type="button"
                className="pub-btn pub-btn-primary"
                onClick={onStartDecision}
              >
                Start a decision <span aria-hidden="true">→</span>
              </button>
            </div>
          </aside>
        </div>
      </main>

      <footer className="pub-footer">
        <span>Counterpoint — The Art of Better Decisions</span>
        <span>Sample content is illustrative · No personal data used</span>
      </footer>
    </div>
  );
}
