import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { apiRequest } from "../../lib/api";
import type { Decision } from "../../types";
import { HistoryCard } from "./HistoryCard";

const PAGE_SIZE = 20;

type HistoryFilter = "all" | "open" | "outcome" | "revisit";

interface HistoryResponse {
  decisions: Decision[];
  total: number;
  outcomes: number;
}

interface HistoryViewProps {
  onSelectDecision: (decision: Decision) => void;
  onNewDecision: () => void;
}

export function HistoryView({
  onSelectDecision,
  onNewDecision,
}: HistoryViewProps) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const [data, setData] = useState<HistoryResponse>({
    decisions: [],
    total: 0,
    outcomes: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await apiRequest<HistoryResponse>(
          `/api/decisions?limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}`
        );
        if (!active) return;
        setData(res);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Could not load decision history."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [page]);

  const filteredDecisions = useMemo(() => {
    const query = search.trim().toLowerCase();
    const now = Date.now();
    return data.decisions.filter((decision) => {
      if (query && !decision.topic.toLowerCase().includes(query)) {
        return false;
      }
      const hasOutcome = Boolean(decision.outcome?.choice);
      const revisitDue = Boolean(
        decision.revisit_at && decision.revisit_at * 1000 <= now
      );
      if (filter === "open") return !hasOutcome;
      if (filter === "outcome") return hasOutcome;
      if (filter === "revisit") return revisitDue;
      return true;
    });
  }, [data.decisions, search, filter]);

  const totalPages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));

  return (
    <section className="history-shell">
      <header className="history-header">
        <div>
          <div className="eyebrow">
            <span className="pulse"></span> ARCHIVE
          </div>
          <h1>Decision history</h1>
          <p>
            {data.total} saved {data.total === 1 ? "decision" : "decisions"} ·{" "}
            {data.outcomes} with recorded outcomes
          </p>
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={onNewDecision}
        >
          New decision
        </button>
      </header>

      <div className="history-controls" role="search" aria-label="Filter decisions">
        <label className="history-search-wrap">
          <Search size={14} strokeWidth={1.75} aria-hidden="true" />
          <input
            type="search"
            className="history-search-input"
            placeholder="Search this page by topic…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search decisions by topic"
          />
        </label>
        <div className="history-filter-group" role="group" aria-label="Status filter">
          {(
            [
              ["all", "All"],
              ["open", "Open"],
              ["outcome", "Outcome saved"],
              ["revisit", "Revisit due"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`history-filter-btn ${filter === value ? "active" : ""}`}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="muted-copy">Loading history…</p>
      ) : data.decisions.length === 0 ? (
        <div className="history-empty">
          <h2>No saved decisions yet</h2>
          <p>Run your first analysis and it will be archived here automatically.</p>
          <button
            type="button"
            className="secondary-button"
            onClick={onNewDecision}
          >
            Start a decision
          </button>
        </div>
      ) : filteredDecisions.length === 0 ? (
        <div className="history-empty">
          <h2>No matching decisions</h2>
          <p>Try clearing the search query or switching the status filter.</p>
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              setSearch("");
              setFilter("all");
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          <div className="history-grid">
            {filteredDecisions.map((decision) => (
              <HistoryCard
                key={decision.id}
                decision={decision}
                onSelect={onSelectDecision}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="history-pagination" aria-label="Pagination">
              <button
                type="button"
                className="secondary-button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft size={14} aria-hidden="true" />
                Previous
              </button>
              <span className="pagination-status">
                Page {page + 1} of {totalPages}
              </span>
              <button
                type="button"
                className="secondary-button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              >
                Next
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
