import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { apiRequest } from "../../lib/api";

interface AgentStep {
  iteration: number;
  state: string;
  tool: string | null;
  summary: string;
  ok: boolean;
}

interface AgentReviewResponse {
  status: "completed" | "failed";
  iterations: number;
  max_iterations: number;
  steps: AgentStep[];
  synthesis: {
    summary: string;
    gaps: string[];
    recommendations: string[];
  };
}

interface AgentLoopPanelProps {
  decisionId: number;
}

export function AgentLoopPanel({ decisionId }: AgentLoopPanelProps) {
  const [result, setResult] = useState<AgentReviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runAudit = async () => {
    setLoading(true);
    setError("");
    try {
      const payload = await apiRequest<AgentReviewResponse>("/api/agent/review", {
        method: "POST",
        body: JSON.stringify({ decision_id: decisionId, max_iterations: 4 }),
      });
      setResult(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Agent audit failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="agent-loop-card">
      <div className="agent-loop-head">
        <div>
          <span className="argument-label">MULTI-AGENT TOOL LOOP</span>
          <h3>Bounded Evidence &amp; Assumption Audit</h3>
        </div>
        <button
          type="button"
          className="secondary-button"
          onClick={runAudit}
          disabled={loading}
        >
          <ShieldCheck size={14} aria-hidden="true" />
          {loading ? "Auditing…" : result ? "Re-run audit" : "Run agent audit"}
        </button>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {result && (
        <div className="agent-loop-body">
          <p className="agent-loop-summary">
            {result.synthesis.summary}{" "}
            <span className="agent-iter-badge">
              {result.iterations}/{result.max_iterations} iterations · {result.status}
            </span>
          </p>

          <ol className="agent-step-list">
            {result.steps.map((step, idx) => (
              <li
                key={`${step.iteration}-${step.state}-${idx}`}
                className={`agent-step-item ${step.ok ? "ok" : "warn"}`}
              >
                <span className="agent-step-state">{step.state}</span>
                {step.tool && (
                  <span className="agent-step-tool">{step.tool}</span>
                )}
                <span className="agent-step-text">{step.summary}</span>
              </li>
            ))}
          </ol>

          {result.synthesis.gaps.length > 0 && (
            <div className="agent-list-block">
              <h4>Identified gaps</h4>
              <ul>
                {result.synthesis.gaps.map((gap) => (
                  <li key={gap}>{gap}</li>
                ))}
              </ul>
            </div>
          )}

          {result.synthesis.recommendations.length > 0 && (
            <div className="agent-list-block">
              <h4>Suggested follow-ups</h4>
              <ul>
                {result.synthesis.recommendations.map((rec) => (
                  <li key={rec}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
