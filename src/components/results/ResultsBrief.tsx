import type { Decision } from "../../types";
import { FormattedText } from "../../lib/formatText";

interface ResultsBriefProps {
  decision: Decision;
}

export function ResultsBrief({ decision }: ResultsBriefProps) {
  return (
    <section className="results" id="results">
      <div className="result-heading">
        <div className="eyebrow">
          <span className="pulse"></span> DECISION ANALYSIS
        </div>
        <h2>{decision.topic}</h2>
        <p className="result-topic">
          Created {new Date(decision.created_at * 1000).toLocaleDateString()}
        </p>
      </div>

      {decision.options && decision.options.length > 0 && (
        <div className="option-comparison">
          <span className="argument-label">OPTIONS BEING COMPARED</span>
          <div>
            {decision.options.map((option) => (
              <span key={option} className="preview-option">
                {option}
              </span>
            ))}
          </div>
        </div>
      )}

      {decision.framing && (
        <div className="framing-card">
          <span className="argument-label">DECISION FRAME</span>
          <FormattedText
            text={decision.framing}
            className="verdict-copy"
          />
        </div>
      )}

      {decision.image_analysis && (
        <div className="image-analysis-note">
          <span className="note-mark">📷</span>
          <div>
            <span className="argument-label">
              VISUAL EVIDENCE · GEMINI
            </span>
            <FormattedText
              text={decision.image_analysis}
              className="verdict-copy"
            />
            {decision.image_name && (
              <small>Analyzed: {decision.image_name}</small>
            )}
          </div>
        </div>
      )}

      {decision.research_review && (
        <div className="evidence-note">
          <span>🔍</span>
          <div>
            <strong>Evidence Review</strong>
            <FormattedText text={decision.research_review} />
          </div>
        </div>
      )}

      <div className="argument-grid">
        <div className="argument-card argument-for">
          <div className="argument-head">
            <div className="argument-symbol">+</div>
            <div>
              <span className="argument-label">SUPPORTING CASE</span>
              <h3>Arguments For</h3>
            </div>
          </div>
          <FormattedText
            text={decision.for}
            sourceCount={decision.sources?.length ?? 0}
            className="argument-copy"
          />
        </div>

        <div className="argument-card argument-against">
          <div className="argument-head">
            <div className="argument-symbol">−</div>
            <div>
              <span className="argument-label">OPPOSING CASE</span>
              <h3>Arguments Against</h3>
            </div>
          </div>
          <FormattedText
            text={decision.against}
            sourceCount={decision.sources?.length ?? 0}
            className="argument-copy"
          />
        </div>
      </div>

      {decision.red_team && (
        <div className="verdict-card">
          <div className="verdict-head">
            <div className="verdict-icon">⚠</div>
            <div>
              <span className="argument-label">RED TEAM REVIEW</span>
              <h3>Critical Review</h3>
            </div>
          </div>
          <FormattedText
            text={decision.red_team}
            sourceCount={decision.sources?.length ?? 0}
            className="verdict-copy"
          />
        </div>
      )}

      <div className="verdict-card">
        <div className="verdict-head">
          <div className="verdict-icon">⚖</div>
          <div>
            <span className="argument-label">
              FINAL SYNTHESIS · {decision.confidence?.toUpperCase() ?? "MEDIUM"}{" "}
              CONFIDENCE
            </span>
            <h3>Judge's Recommendation</h3>
          </div>
        </div>
        <FormattedText
          text={decision.verdict}
          sourceCount={decision.sources?.length ?? 0}
          className="verdict-copy"
        />
      </div>

      {decision.sources && decision.sources.length > 0 && (
        <div className="framing-card">
          <span className="argument-label">
            SOURCES · TAVILY RESEARCHER
          </span>
          <div className="verdict-copy">
            <ol>
              {decision.sources.map((source, index) => (
                <li key={index} id={`source-${index + 1}`}>
                  <strong>{source.title}</strong>
                  <br />
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {source.url}
                  </a>
                  {source.published_date && (
                    <small> · Published {source.published_date}</small>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      <div className="dialog-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={() => window.location.reload()}
        >
          Start new decision
        </button>
      </div>
    </section>
  );
}
