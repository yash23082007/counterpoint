import { useState } from "react";
import type { Decision, Scenario } from "../../types";
import { FormattedText } from "../../lib/formatText";
import { ScorecardMatrix } from "./ScorecardMatrix";
import { ScenarioPanel } from "./ScenarioPanel";
import { TimelinePanel } from "./TimelinePanel";
import { RevisitDatePicker } from "../lifecycle/RevisitDatePicker";
import { OutcomeCapture } from "../lifecycle/OutcomeCapture";
import { AgentLoopPanel } from "./AgentLoopPanel";

interface ResultsBriefProps {
  decision: Decision;
  onNewDecision: () => void;
}

type ResultsTab =
  | "brief"
  | "arguments"
  | "redteam"
  | "scorecard"
  | "sources"
  | "scenario"
  | "timeline";

export function ResultsBrief({ decision: initialDecision, onNewDecision }: ResultsBriefProps) {
  const [decision, setDecision] = useState(initialDecision);
  const [tab, setTab] = useState<ResultsTab>("brief");

  const handleScenarioSaved = (scenario: Scenario) => {
    setDecision((d) => ({
      ...d,
      scenarios: [...(d.scenarios ?? []), scenario].slice(-12),
    }));
  };

  const tabs: { key: ResultsTab; label: string; show: boolean }[] = [
    { key: "brief", label: "Executive brief", show: true },
    {
      key: "arguments",
      label: "Arguments & debate",
      show: !!(decision.for || decision.against),
    },
    {
      key: "redteam",
      label: "Red-team analysis",
      show: !!decision.red_team,
    },
    {
      key: "scorecard",
      label: "Weighted scorecard",
      show: !!(decision.scorecard && decision.scorecard.length > 0),
    },
    {
      key: "sources",
      label: `Evidence & sources${decision.sources?.length ? ` (${decision.sources.length})` : ""}`,
      show: !!(decision.sources && decision.sources.length > 0),
    },
    { key: "scenario", label: "Scenario testing", show: !!decision.id },
    { key: "timeline", label: "Timeline", show: !!decision.id },
  ];
  const visibleTabs = tabs.filter((t) => t.show);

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

      <div className="results-tabs" role="tablist" aria-label="Decision brief sections">
        {visibleTabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? "is-active" : ""}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "brief" && (
        <>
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
                  <small>Analysed: {decision.image_name}</small>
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
            {decision.change_triggers && decision.change_triggers.length > 0 && (
              <div style={{ marginTop: "16px" }}>
                <h4 style={{ fontSize: "12px", fontWeight: 600 }}>
                  What would change this view:
                </h4>
                <ul style={{ marginTop: "8px", paddingLeft: "20px" }}>
                  {decision.change_triggers.map((trigger, idx) => (
                    <li key={idx} style={{ fontSize: "12px", marginBottom: "4px" }}>
                      {trigger}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {decision.id && <AgentLoopPanel decisionId={decision.id} />}

          {decision.id && (
            <div className="lifecycle-card">
              <span className="argument-label">DECISION LIFECYCLE</span>

              <RevisitDatePicker
                decisionId={decision.id}
                initialDate={decision.revisit_at}
                onUpdate={(date) => {
                  setDecision({ ...decision, revisit_at: date });
                }}
              />

              <div style={{ marginTop: "24px" }}>
                <OutcomeCapture
                  decisionId={decision.id}
                  initialOutcome={decision.outcome}
                  onUpdate={(outcome) => {
                    setDecision({ ...decision, outcome });
                  }}
                />
              </div>
            </div>
          )}

          <div className="dialog-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onNewDecision}
            >
              Start new decision
            </button>
          </div>
        </>
      )}

      {tab === "arguments" && (
        <div className="argument-grid">
          {decision.for && (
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
          )}

          {decision.against && (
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
          )}
        </div>
      )}

      {tab === "redteam" && decision.red_team && (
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

      {tab === "scorecard" && decision.scorecard && (
        <ScorecardMatrix
          scorecard={decision.scorecard}
          options={decision.comparison_options ?? decision.options ?? []}
          criteria={decision.criteria}
          weightedTotals={decision.weighted_totals}
          sourceCount={decision.sources?.length ?? 0}
        />
      )}

      {tab === "sources" && decision.sources && decision.sources.length > 0 && (
        <div className="framing-card">
          <span className="argument-label">
            SOURCES · TAVILY RESEARCHER · {decision.sources.length} VERIFIED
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

      {tab === "scenario" && decision.id && (
        <ScenarioPanel decision={decision} onScenarioSaved={handleScenarioSaved} />
      )}

      {tab === "timeline" && decision.id && (
        <TimelinePanel decision={decision} />
      )}
    </section>
  );
}
