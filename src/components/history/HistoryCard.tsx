import { Calendar, CheckCircle2, ArrowUpRight } from "lucide-react";
import type { Decision } from "../../types";

interface HistoryCardProps {
  decision: Decision;
  onSelect: (decision: Decision) => void;
}

export function HistoryCard({ decision, onSelect }: HistoryCardProps) {
  const created = decision.created_at
    ? new Date(decision.created_at * 1000).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";

  const hasOutcome = Boolean(decision.outcome?.choice);
  const revisitDue = Boolean(
    decision.revisit_at && decision.revisit_at * 1000 <= Date.now()
  );

  return (
    <button
      type="button"
      className="history-card"
      onClick={() => onSelect(decision)}
    >
      <div className="history-card-top">
        <span className="history-date">{created}</span>
        <div className="history-badges">
          {revisitDue && (
            <span className="history-badge due">
              <Calendar size={12} aria-hidden="true" />
              Revisit due
            </span>
          )}
          {hasOutcome && (
            <span className="history-badge done">
              <CheckCircle2 size={12} aria-hidden="true" />
              Outcome saved
            </span>
          )}
        </div>
      </div>

      <h3 className="history-topic">{decision.topic}</h3>

      <div className="history-card-bottom">
        <span className="history-criteria-count">
          {decision.criteria?.length ?? 0} criteria ·{" "}
          {decision.options?.length ?? 0} options
        </span>
        <span className="history-open">
          Open brief
          <ArrowUpRight size={13} aria-hidden="true" />
        </span>
      </div>
    </button>
  );
}
