import { useEffect, useState } from "react";
import type { Decision, QuotaResponse } from "../../types";
import { apiRequest } from "../../lib/api";
import { FormattedText } from "../../lib/formatText";

interface LearningViewProps {
  onOpenDecision: (decision: Decision) => void;
}

export function LearningView({ onOpenDecision }: LearningViewProps) {
  const [quota, setQuota] = useState<QuotaResponse | null>(null);
  const [review, setReview] = useState<{ text: string; outcomes: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [outcomes, setOutcomes] = useState<Decision[]>([]);

  useEffect(() => {
    apiRequest<QuotaResponse>("/api/quota")
      .then(setQuota)
      .catch(() => {});
    apiRequest<{ decisions: Decision[] }>("/api/decisions?limit=20&offset=0")
      .then((res) =>
        setOutcomes(
          (res.decisions ?? []).filter((d) => d.outcome?.choice)
        )
      )
      .catch(() => {});
  }, []);

  const runReview = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await apiRequest<{ review: string; outcomes_reviewed: number }>(
        "/api/decisions/learning-review",
        { method: "POST" }
      );
      setReview({ text: res.review, outcomes: res.outcomes_reviewed });
      apiRequest<QuotaResponse>("/api/quota").then(setQuota).catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Learning review failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="learning-view">
      <div className="page-heading">
        <span className="eyebrow">OUTCOMES &amp; LEARNING</span>
        <h2>Learning review</h2>
        <p className="muted-copy">
          Synthesised from your reported outcomes (up to 30 supported).
          Reflects your logged experience rather than external ground truth.
        </p>
      </div>

      <div className="learning-layout">
        <section className="lifecycle-card">
          <div className="learning-head">
            <div>
              <span className="argument-label">LEARNING REVIEW</span>
              <p className="muted-copy">
                {quota
                  ? (() => {
                      const bucket = quota.quotas["learning-review"];
                      return bucket
                        ? `${bucket.remaining} of ${bucket.limit} learning reviews left today`
                        : "Checking quota…";
                    })()
                  : "Checking quota…"}
              </p>
            </div>
            <button
              type="button"
              className="save-button"
              onClick={runReview}
              disabled={
                busy ||
                (quota
                  ? (quota.quotas["learning-review"]?.remaining ?? 0) <= 0
                  : false)
              }
            >
              {busy ? "Synthesising…" : review ? "Refresh synthesis" : "Generate review"}
            </button>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          {review ? (
            <div className="learning-review-body">
              <p className="learning-meta">
                Based on {review.outcomes} reported outcomes.
              </p>
              <FormattedText text={review.text} className="verdict-copy" />
            </div>
          ) : (
            <p className="muted-copy">
              Record outcomes on at least two decisions, then generate a
              synthesis of what your experience suggests.
            </p>
          )}
        </section>

        <section className="lifecycle-card">
          <span className="argument-label">RECENT REPORTED OUTCOMES</span>
          {outcomes.length === 0 ? (
            <p className="muted-copy">No outcomes recorded yet.</p>
          ) : (
            <ul className="learning-outcome-list">
              {outcomes.slice(0, 10).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="learning-outcome"
                    onClick={() => onOpenDecision(item)}
                  >
                    <span className="learning-outcome-topic">{item.topic}</span>
                    <span className="learning-outcome-meta">
                      {item.outcome?.choice}
                      {item.outcome?.usefulness
                        ? ` · ${item.outcome.usefulness === "yes" ? "Helpful" : item.outcome.usefulness === "partly" ? "Partly" : "Not helpful"}`
                        : ""}
                    </span>
                    {item.outcome?.notes && (
                      <span className="learning-outcome-note">
                        {item.outcome.notes.slice(0, 140)}
                        {item.outcome.notes.length > 140 ? "…" : ""}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </section>
  );
}
