import { useState } from "react";
import { useAuth } from "./hooks/useAuth";
import { useCriteria } from "./hooks/useCriteria";
import { useWorkflowStream } from "./hooks/useWorkflowStream";
import { AuthView } from "./components/auth/AuthView";
import { DecisionForm } from "./components/decision/DecisionForm";
import { AnalysisProgressCard } from "./components/analysis/AnalysisProgressCard";
import { ResultsBrief } from "./components/results/ResultsBrief";
import type { DecisionSubmitData } from "./components/decision/DecisionForm";
import type { Decision } from "./types";
import "./styles/main.css";

type AppView = "form" | "analyzing" | "results";

export function App() {
  const { user, loading } = useAuth();
  const { criteria } = useCriteria(user);
  const { stages, error, isStreaming, startStream, cancelStream } =
    useWorkflowStream();
  const [view, setView] = useState<AppView>("form");
  const [currentResult, setCurrentResult] = useState<Decision | null>(null);

  const handleDecisionSubmit = async (data: DecisionSubmitData) => {
    setView("analyzing");
    
    try {
      const analysisResult = await startStream(
        "/api/debate?stream=true",
        data
      );

      if (analysisResult) {
        setCurrentResult(analysisResult);
        setView("results");
      }
    } catch (err) {
      console.error("Analysis failed:", err);
      // Error is already in the stream state
    }
  };

  const handleCancel = () => {
    cancelStream();
    setView("form");
  };

  const handleNewDecision = () => {
    setView("form");
    setCurrentResult(null);
  };

  if (loading) {
    return (
      <div className="loading-card">
        <div className="eyebrow">
          <span className="pulse"></span> CONNECTING
        </div>
        <h2>Loading your workspace...</h2>
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4.5 7.5h13m0 0-3-3m3 3-3 3M19.5 16.5h-13m0 0 3-3m-3 3 3 3" />
            </svg>
          </span>
          <span>Counterpoint</span>
        </div>
        <div className="side-label">Workspace</div>
        <button
          className="nav-item active"
          onClick={handleNewDecision}
          disabled={isStreaming}
        >
          <span>✳</span> New decision
        </button>
        <div className="side-label criteria-label">
          Your criteria
          <button className="tiny-button" aria-label="Edit criteria">
            Edit
          </button>
        </div>
        <div className="criteria-list">
          {criteria.length === 0 ? (
            <p className="empty-criteria">No criteria yet</p>
          ) : (
            criteria.map((crit, index) => (
              <div key={crit} className="criterion">
                <span className={`dot dot-${index % 4}`}></span>
                <span>{crit}</span>
              </div>
            ))
          )}
        </div>
        <div className="sidebar-footer">
          <span className="user-email">{user.email}</span>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Decisions <span>/</span>{" "}
            <b>
              {view === "form"
                ? "New decision"
                : view === "analyzing"
                ? "Analyzing..."
                : "Results"}
            </b>
          </div>
        </header>

        {view === "form" && (
          <>
            <section className="intro">
              <div className="eyebrow">
                <span className="pulse"></span> EVIDENCE-LED DECISIONS
              </div>
              <h1>
                Think it through.
                <br />
                <em>Then decide.</em>
              </h1>
              <p>
                Put a real decision on trial. The team compares each path
                against your criteria before a judge weighs the trade-offs.
              </p>
            </section>

            <DecisionForm
              user={user}
              criteria={criteria}
              onSubmit={handleDecisionSubmit}
            />
          </>
        )}

        {view === "analyzing" && (
          <>
            {error ? (
              <div className="loading-card">
                <div className="eyebrow">
                  <span className="pulse"></span> ERROR
                </div>
                <h2>Analysis failed</h2>
                <p className="form-error" role="alert">
                  {error}
                </p>
                <button
                  className="secondary-button"
                  onClick={handleNewDecision}
                >
                  Try again
                </button>
              </div>
            ) : (
              <AnalysisProgressCard
                stages={stages}
                onCancel={handleCancel}
              />
            )}
          </>
        )}

        {view === "results" && currentResult && (
          <ResultsBrief decision={currentResult} />
        )}
      </main>
    </div>
  );
}
