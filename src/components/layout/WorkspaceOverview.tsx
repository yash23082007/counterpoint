import { useEffect, useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { apiRequest } from "../../lib/api";
import type { Decision } from "../../types";
import { HairlineIsoAccent } from "./HairlineIsoAccent";

interface OutcomeSummary {
  recorded: number;
  rated: number;
  helpful: number;
  partly: number;
  unhelpful: number;
}

interface MonthlyPoint {
  month: string;
  decisions: number;
  outcomes: number;
}

interface InsightsPayload {
  decisions: number;
  outcomes: OutcomeSummary;
  revisits_due: number;
  activity: MonthlyPoint[];
}

interface WorkspaceOverviewProps {
  onNewDecision: () => void;
  onOpenHistory: () => void;
  onOpenDecision: (decision: Decision) => void;
}

export function WorkspaceOverview({
  onNewDecision,
  onOpenHistory,
  onOpenDecision,
}: WorkspaceOverviewProps) {
  const [insights, setInsights] = useState<InsightsPayload | null>(null);
  const [recent, setRecent] = useState<Decision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [insightsRes, decisionsRes] = await Promise.all([
          apiRequest<InsightsPayload>("/api/insights"),
          apiRequest<{ decisions: Decision[] }>("/api/decisions?limit=5&offset=0"),
        ]);
        if (!active) return;
        setInsights(insightsRes);
        setRecent(decisionsRes.decisions ?? []);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load overview.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const maxActivity = Math.max(
    1,
    ...(insights?.activity ?? []).map((pt) => Math.max(pt.decisions, pt.outcomes))
  );

  return (
    <section className="overview-shell">
      <div className="overview-hero">
        <div className="overview-hero-copy">
          <div className="eyebrow">
            <span className="pulse"></span> DECISION WORKSPACE
          </div>
          <h1>
            Structured debate.
            <br />
            <em>Calibrated judgement.</em>
          </h1>
          <p>
            Track saved briefs, review upcoming revisits, and launch a new
            evidence-led analysis across text, criteria, and visual inputs.
          </p>
          <div className="overview-hero-actions">
            <button
              type="button"
              className="primary-button"
              onClick={onNewDecision}
            >
              <Plus size={15} strokeWidth={2} aria-hidden="true" />
              New decision
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={onOpenHistory}
            >
              Browse history
              <ArrowRight size={14} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>
        <HairlineIsoAccent />
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {!loading && (insights?.revisits_due ?? 0) > 0 && (
        <div className="revisit-alert" role="status">
          <strong>
            {insights!.revisits_due} decision
            {insights!.revisits_due === 1 ? " has" : "s have"} reached{" "}
            {insights!.revisits_due === 1 ? "its" : "their"} revisit date.
          </strong>{" "}
          Record what actually happened to calibrate future briefs.{" "}
          <button type="button" className="tiny-button" onClick={onOpenHistory}>
            Review in history
          </button>
        </div>
      )}

      <div className="overview-stats-grid" aria-label="Workspace metrics">
        <article className="stat-card">
          <span className="stat-label">Saved decisions</span>
          <strong className="stat-value">
            {loading ? "—" : (insights?.decisions ?? 0)}
          </strong>
        </article>
        <article className="stat-card">
          <span className="stat-label">Recorded outcomes</span>
          <strong className="stat-value">
            {loading ? "—" : (insights?.outcomes.recorded ?? 0)}
          </strong>
        </article>
        <article className="stat-card">
          <span className="stat-label">Revisits due</span>
          <strong className="stat-value">
            {loading ? "—" : (insights?.revisits_due ?? 0)}
          </strong>
        </article>
        <article className="stat-card">
          <span className="stat-label">Rated helpful</span>
          <strong className="stat-value">
            {loading
              ? "—"
              : insights && insights.outcomes.rated > 0
                ? `${Math.round((insights.outcomes.helpful / insights.outcomes.rated) * 100)}%`
                : "—"}
          </strong>
        </article>
      </div>

      <div className="overview-panels">
        <section className="overview-panel">
          <div className="overview-panel-head">
            <h2>Recent decisions</h2>
            <button
              type="button"
              className="tiny-button"
              onClick={onOpenHistory}
            >
              View all
            </button>
          </div>
          {loading ? (
            <p className="muted-copy">Loading recent briefs…</p>
          ) : recent.length === 0 ? (
            <div className="overview-empty">
              <p className="muted-copy">
                You have no saved decisions yet. Frame a real choice with 2–5
                options to run live web research, opposing arguments, and a
                weighted scorecard.
              </p>
              <button
                type="button"
                className="primary-button"
                onClick={onNewDecision}
              >
                <Plus size={15} strokeWidth={2} aria-hidden="true" />
                Frame your first decision
              </button>
            </div>
          ) : (
            <ul className="recent-list">
              {recent.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="recent-row"
                    onClick={() => onOpenDecision(item)}
                  >
                    <span className="recent-topic">{item.topic}</span>
                    <span className="recent-meta">
                      {item.revisit_at && !item.outcome?.choice
                        ? `Revisit ${new Date(item.revisit_at * 1000).toLocaleDateString()}`
                        : item.outcome?.choice
                          ? "Outcome recorded"
                          : "Open"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="overview-panel">
          <div className="overview-panel-head">
            <h2>Six-month activity</h2>
            <span className="muted-copy">UTC</span>
          </div>
          {loading || !insights?.activity?.length ? (
            <p className="muted-copy">No activity recorded yet.</p>
          ) : (
            <div className="activity-bars" role="img" aria-label="Monthly decision activity">
              {insights.activity.map((point) => (
                <div key={point.month} className="activity-col">
                  <div className="activity-track">
                    <div
                      className="activity-fill decisions"
                      style={{
                        height: `${Math.round((point.decisions / maxActivity) * 100)}%`,
                      }}
                      title={`${point.decisions} decisions`}
                    />
                    <div
                      className="activity-fill outcomes"
                      style={{
                        height: `${Math.round((point.outcomes / maxActivity) * 100)}%`,
                      }}
                      title={`${point.outcomes} outcomes`}
                    />
                  </div>
                  <span className="activity-label">
                    {point.month.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
