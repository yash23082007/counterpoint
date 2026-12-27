import { useState } from "react";
import type { Decision, Scenario, WeightedTotal } from "../../types";
import { apiRequest } from "../../lib/api";
import { FormattedText } from "../../lib/formatText";

interface ScenarioPanelProps {
  decision: Decision;
  onScenarioSaved: (scenario: Scenario) => void;
}

const LEVELS = [
  { value: 1, label: "Lower" },
  { value: 2, label: "Normal" },
  { value: 3, label: "Highest" },
] as const;

function formatScore(score: number | null) {
  return score === null ? "—" : score.toFixed(2);
}

export function ScenarioPanel({ decision, onScenarioSaved }: ScenarioPanelProps) {
  const criteria = decision.criteria ?? [];
  const initialWeights = Object.fromEntries(
    criteria.map((c) => [c, decision.weights?.[c] ?? 2])
  );
  const [weights, setWeights] = useState<Record<string, number>>(initialWeights);
  const [assumption, setAssumption] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [latest, setLatest] = useState<Scenario | null>(null);

  const scenarios = decision.scenarios ?? [];

  const winner = (totals: WeightedTotal[] | undefined) => {
    if (!totals?.length) return null;
    return totals.reduce((best, t) =>
      (t.weighted_score ?? -1) > (best.weighted_score ?? -1) ? t : best
    );
  };

  const currentWinner = winner(decision.weighted_totals);
  const latestWinner = winner(latest?.weighted_totals);
  const flipped =
    latest &&
    currentWinner &&
    latestWinner &&
    currentWinner.option !== latestWinner.option;

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await apiRequest<{ scenario: Scenario }>(
        `/api/decisions/${decision.id}/scenario`,
        {
          method: "POST",
          body: JSON.stringify({ weights, assumption }),
        }
      );
      setLatest(res.scenario);
      onScenarioSaved(res.scenario);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scenario test failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="scenario-panel">
      <span className="argument-label">SCENARIO SENSITIVITY TESTING</span>
      <p className="scorecard-note">
        Adjust criterion priorities to see how the recommendation shifts using
        saved evidence. No new web searches are run.
      </p>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="scenario-controls">
        {criteria.map((criterion) => (
          <div key={criterion} className="scenario-control">
            <span className="scenario-control-label">{criterion}</span>
            <div className="scenario-levels" role="radiogroup" aria-label={criterion}>
              {LEVELS.map((level) => (
                <button
                  key={level.value}
                  type="button"
                  role="radio"
                  aria-checked={weights[criterion] === level.value}
                  className={weights[criterion] === level.value ? "is-active" : ""}
                  onClick={() =>
                    setWeights((w) => ({ ...w, [criterion]: level.value }))
                  }
                >
                  {level.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <label className="scenario-assumption-label">
        What could change your mind? <span>(optional)</span>
        <textarea
          className="scenario-assumption"
          rows={2}
          maxLength={1000}
          placeholder="e.g. Sustained writes exceeding 400 req/s or enterprise contracts requiring row-level security."
          value={assumption}
          onChange={(e) => setAssumption(e.target.value)}
        />
      </label>

      <div className="dialog-actions">
        <button
          type="button"
          className="save-button"
          onClick={submit}
          disabled={busy}
        >
          {busy ? "Reassessing…" : "Save scenario snapshot"}
        </button>
      </div>

      {(latest || scenarios.length > 0) && (
        <div className="scenario-results">
          <div className="scenario-compare">
            <div className="scenario-side">
              <span className="argument-label">CURRENT SCENARIO</span>
              <strong>{currentWinner?.option ?? "—"}</strong>
              <span className="scenario-score pub-num">
                Weighted score: {formatScore(currentWinner?.weighted_score ?? null)}
              </span>
            </div>
            <div className={`scenario-side ${flipped ? "is-flipped" : ""}`}>
              <span className="argument-label">
                {flipped ? "MODIFIED SCENARIO · RECOMMENDATION FLIPS" : "MODIFIED SCENARIO"}
              </span>
              <strong>{latestWinner?.option ?? "—"}</strong>
              <span className="scenario-score pub-num">
                Weighted score: {formatScore(latestWinner?.weighted_score ?? null)}
              </span>
            </div>
          </div>

          {latest && (
            <div className="scenario-verdict">
              <FormattedText text={latest.verdict} className="verdict-copy" />
            </div>
          )}

          {scenarios.length > 0 && (
            <div className="scenario-history">
              <span className="argument-label">SAVED SCENARIOS</span>
              <ul>
                {[...scenarios].reverse().slice(0, 6).map((sc, i) => {
                  const w = sc.weighted_totals ?? [];
                  const win = w.reduce((b, t) =>
                    (t.weighted_score ?? -1) > (b.weighted_score ?? -1) ? t : b
                  );
                  return (
                    <li key={i}>
                      <span>{win.option}</span>
                      <span className="pub-num">{formatScore(win.weighted_score ?? null)}</span>
                      <small>
                        {new Date(sc.created_at * 1000).toLocaleDateString()}
                        {sc.assumption ? ` · ${sc.assumption.slice(0, 60)}` : ""}
                      </small>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
