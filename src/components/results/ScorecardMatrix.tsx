import type { ScorecardRow, WeightedTotal } from "../../types";

interface ScorecardMatrixProps {
  scorecard: ScorecardRow[];
  options: string[];
  criteria: string[];
  weightedTotals?: WeightedTotal[];
  sourceCount: number;
}

export function ScorecardMatrix({
  scorecard,
  options,
  criteria,
  weightedTotals,
  sourceCount,
}: ScorecardMatrixProps) {
  const getRow = (option: string, criterion: string) => {
    return scorecard.find(
      (row) => row.option === option && row.criterion === criterion
    );
  };

  const getFitLevel = (score: number | null): string => {
    if (score === null) return "";
    if (score <= 2) return "low";
    if (score <= 3.5) return "medium";
    return "high";
  };

  return (
    <div className="framing-card">
      <span className="argument-label">
        WEIGHTED SCORECARD · 0-5 FIT SCALE
      </span>
      
      <p className="scorecard-note">
        These scores are rough model estimates of fit, not measurements or
        predictions. Close scores indicate uncertainty. Check the reasoning and
        sources for each comparison.
      </p>

      <div style={{ overflowX: "auto", marginTop: "16px" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th
                style={{
                  textAlign: "left",
                  padding: "8px",
                  borderBottom: "1px solid var(--line)",
                  fontWeight: 600,
                  fontSize: "11px",
                }}
              >
                Option / Criterion
              </th>
              {criteria.map((criterion) => (
                <th
                  key={criterion}
                  style={{
                    textAlign: "center",
                    padding: "8px",
                    borderBottom: "1px solid var(--line)",
                    fontWeight: 600,
                    fontSize: "11px",
                  }}
                >
                  {criterion}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {options.map((option) => (
              <tr key={option}>
                <td
                  style={{
                    padding: "8px",
                    borderBottom: "1px solid var(--line)",
                    fontWeight: 600,
                    fontSize: "12px",
                  }}
                >
                  {option}
                </td>
                {criteria.map((criterion) => {
                  const row = getRow(option, criterion);
                  const score = row?.score ?? null;
                  const fitLevel = score !== null ? getFitLevel(score) : "";

                  return (
                    <td
                      key={`${option}-${criterion}`}
                      data-fit={fitLevel}
                      style={{
                        padding: "8px",
                        borderBottom: "1px solid var(--line)",
                        textAlign: "center",
                        fontSize: "12px",
                      }}
                      className="scorecard-matrix-cell"
                    >
                      <div>
                        <strong>
                          {score !== null ? score.toFixed(1) : "—"}
                        </strong>
                      </div>
                      {row && (
                        <details style={{ marginTop: "4px" }}>
                          <summary
                            style={{
                              cursor: "pointer",
                              fontSize: "10px",
                              color: "var(--muted)",
                            }}
                          >
                            reasoning
                          </summary>
                          <div
                            style={{
                              marginTop: "8px",
                              textAlign: "left",
                              fontSize: "11px",
                              lineHeight: "1.5",
                            }}
                          >
                            {row.reasoning}
                            {row.sources && row.sources.length > 0 && (
                              <div style={{ marginTop: "4px" }}>
                                <strong>Sources:</strong>{" "}
                                {row.sources.map((num, idx) => (
                                  <span key={num}>
                                    {num <= sourceCount ? (
                                      <a
                                        href={`#source-${num}`}
                                        className="inline-citation"
                                      >
                                        [{num}]
                                      </a>
                                    ) : (
                                      `[${num}]`
                                    )}
                                    {idx < (row.sources?.length ?? 0) - 1 ? " " : ""}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </details>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {weightedTotals && weightedTotals.length > 0 && (
        <div style={{ marginTop: "20px" }}>
          <h4 style={{ fontSize: "12px", fontWeight: 600, marginBottom: "8px" }}>
            Weighted Totals (deterministic backend calculation)
          </h4>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {weightedTotals.map((total) => (
              <div
                key={total.option}
                style={{
                  padding: "10px 14px",
                  border: "1px solid var(--line)",
                  borderRadius: "6px",
                  background: "var(--mist)",
                }}
              >
                <div style={{ fontSize: "11px", color: "var(--muted)" }}>
                  {total.option}
                </div>
                <div
                  style={{
                    fontSize: "24px",
                    fontWeight: 600,
                    color: "var(--ink)",
                  }}
                >
                  {total.weighted_score !== null
                    ? total.weighted_score.toFixed(2)
                    : "—"}
                </div>
                <div style={{ fontSize: "10px", color: "var(--muted)" }}>
                  {total.scored_criteria} of {total.total_criteria} criteria
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
