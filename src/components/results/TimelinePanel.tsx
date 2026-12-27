import type { Decision } from "../../types";

interface TimelineEvent {
  n: number;
  title: string;
  date: string;
  detail: string;
  status: "done" | "pending";
}

function formatDateTime(ts: number) {
  return new Date(ts * 1000).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(ts: number) {
  return new Date(ts * 1000).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function TimelinePanel({ decision }: { decision: Decision }) {
  const events: TimelineEvent[] = [];
  let n = 1;

  const criteriaCount = decision.criteria?.length ?? 0;
  const optionsCount = decision.options?.length ?? 0;
  events.push({
    n: n++,
    title: "Decision framed",
    date: formatDateTime(decision.created_at),
    detail: `${optionsCount} options and ${criteriaCount} weighted criteria saved.`,
    status: "done",
  });

  const winner = decision.weighted_totals?.reduce((best, t) =>
    (t.weighted_score ?? -1) > (best.weighted_score ?? -1) ? t : best
  );
  events.push({
    n: n++,
    title: "7-stage analysis completed",
    date: formatDateTime(decision.created_at),
    detail: winner
      ? `Recommendation: ${winner.option} (${winner.weighted_score?.toFixed(2) ?? "—"} / 5.00, ${decision.confidence ?? "medium"} confidence, ${decision.sources?.length ?? 0} sources).`
      : "Analysis completed.",
    status: "done",
  });

  for (const sc of decision.scenarios ?? []) {
    const win = (sc.weighted_totals ?? []).reduce((b, t) =>
      (t.weighted_score ?? -1) > (b.weighted_score ?? -1) ? t : b
    );
    events.push({
      n: n++,
      title: "Scenario reassessment",
      date: formatDateTime(sc.created_at),
      detail: `Winner under new priorities: ${win.option} (${win.weighted_score?.toFixed(2) ?? "—"}).${sc.assumption ? ` Assumption: ${sc.assumption.slice(0, 120)}` : ""}`,
      status: "done",
    });
  }

  if (decision.revisit_at) {
    events.push({
      n: n++,
      title: "Revisit date scheduled",
      date: formatDate(decision.revisit_at * 1000),
      detail:
        decision.revisit_at * 1000 <= Date.now()
          ? "Revisit date has passed — record what actually happened."
          : "Scheduled revisit to re-evaluate this decision.",
      status: decision.revisit_at * 1000 <= Date.now() ? "pending" : "done",
    });
  }

  if (decision.outcome?.updated_at || decision.outcome?.choice) {
    events.push({
      n: n++,
      title: "Outcome capture & learning review",
      date: decision.outcome.updated_at
        ? formatDateTime(decision.outcome.updated_at)
        : formatDate(decision.created_at),
      detail: `Outcome recorded: ${decision.outcome.choice}${decision.outcome.usefulness ? ` · ${decision.outcome.usefulness}` : ""}.`,
      status: "done",
    });
  } else {
    events.push({
      n: n++,
      title: "Outcome capture & learning review",
      date: "Pending",
      detail: "Record what actually happened once the decision plays out.",
      status: "pending",
    });
  }

  return (
    <div className="timeline-panel">
      <span className="argument-label">DECISION TIMELINE</span>
      <p className="scorecard-note">
        Chronological audit trail from initial framing to outcome capture.
      </p>
      <ol className="timeline-list">
        {events.map((event) => (
          <li key={event.n} className={`timeline-event ${event.status}`}>
            <span className="timeline-n">{event.n}</span>
            <div className="timeline-body">
              <div className="timeline-head">
                <strong>{event.title}</strong>
                <span className="timeline-date">{event.date}</span>
              </div>
              <p>{event.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
