import { useState } from "react";
import { Menu } from "lucide-react";
import { useAuth } from "./hooks/useAuth";
import { useCriteria } from "./hooks/useCriteria";
import { useWorkflowStream } from "./hooks/useWorkflowStream";
import { AuthView } from "./components/auth/AuthView";
import { LandingView } from "./components/landing/LandingView";
import { SampleBriefView } from "./components/landing/SampleBriefView";
import { Sidebar } from "./components/layout/Sidebar";
import type { NavSection } from "./components/layout/Sidebar";
import { MobileNav } from "./components/layout/MobileNav";
import { WorkspaceOverview } from "./components/layout/WorkspaceOverview";
import { HistoryView } from "./components/history/HistoryView";
import { LearningView } from "./components/learning/LearningView";
import { AccountView } from "./components/account/AccountView";
import { DecisionForm } from "./components/decision/DecisionForm";
import { AnalysisProgressCard } from "./components/analysis/AnalysisProgressCard";
import { ResultsBrief } from "./components/results/ResultsBrief";
import type { DecisionSubmitData } from "./components/decision/DecisionForm";
import type { Decision } from "./types";
import "./styles/main.css";

type AppView =
  | "overview"
  | "form"
  | "history"
  | "learning"
  | "account"
  | "analyzing"
  | "results";
type PublicView = "landing" | "sample" | "auth";

export function App() {
  const { user, loading, logout } = useAuth();
  const { criteria } = useCriteria(user);
  const { stages, error, isStreaming, startStream, cancelStream } =
    useWorkflowStream();
  const [view, setView] = useState<AppView>("overview");
  const [publicView, setPublicView] = useState<PublicView>("landing");
  const [currentResult, setCurrentResult] = useState<Decision | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeSection: NavSection =
    view === "overview" ||
    view === "learning" ||
    view === "account"
      ? view
      : view === "history"
        ? "history"
        : "form";

  const handleNavigate = (section: NavSection) => {
    setDrawerOpen(false);
    if (section === "form") {
      setCurrentResult(null);
    }
    setView(section);
  };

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
    }
  };

  const handleCancel = () => {
    cancelStream();
    setView("form");
  };

  const handleNewDecision = () => {
    setCurrentResult(null);
    setView("form");
  };

  const handleOpenDecision = (decision: Decision) => {
    setCurrentResult(decision);
    setView("results");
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
    if (publicView === "sample") {
      return (
        <SampleBriefView
          onBack={() => setPublicView("landing")}
          onStartDecision={() => setPublicView("auth")}
          onSignIn={() => setPublicView("auth")}
        />
      );
    }
    if (publicView === "auth") {
      return (
        <AuthView
          onBack={() => setPublicView("landing")}
          onExploreSample={() => setPublicView("sample")}
        />
      );
    }
    return (
      <LandingView
        onSignIn={() => setPublicView("auth")}
        onStartDecision={() => setPublicView("auth")}
        onExploreSample={() => setPublicView("sample")}
      />
    );
  }

  const breadcrumbLabel =
    view === "overview"
      ? "Overview"
      : view === "history"
        ? "History"
        : view === "learning"
          ? "Outcomes & learning"
          : view === "account"
            ? "Account settings"
            : view === "form"
              ? "New decision"
              : view === "analyzing"
                ? "Analyzing..."
                : "Results";

  return (
    <div className={`app-shell ${drawerOpen ? "drawer-open" : ""}`}>
      {drawerOpen && (
        <button
          type="button"
          className="mobile-drawer-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <Sidebar
        user={user}
        criteria={criteria}
        activeSection={activeSection}
        disabled={isStreaming}
        onNavigate={handleNavigate}
        onLogout={() => {
          void logout();
        }}
      />

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              type="button"
              className="mobile-menu-trigger"
              aria-label="Open navigation menu"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={16} aria-hidden="true" />
            </button>
            Decisions <span>/</span> <b>{breadcrumbLabel}</b>
          </div>
        </header>

        {view === "overview" && (
          <WorkspaceOverview
            onNewDecision={handleNewDecision}
            onOpenHistory={() => setView("history")}
            onOpenDecision={handleOpenDecision}
          />
        )}

        {view === "history" && (
          <HistoryView
            onSelectDecision={handleOpenDecision}
            onNewDecision={handleNewDecision}
          />
        )}

        {view === "learning" && (
          <LearningView onOpenDecision={handleOpenDecision} />
        )}

        {view === "account" && (
          <AccountView user={user} onDeleted={() => void logout()} />
        )}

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

      <MobileNav
        activeSection={activeSection}
        disabled={isStreaming}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
