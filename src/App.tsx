import { useEffect, useState } from "react";
import { usePage } from "./hooks/usePage";
import { InfoView, SiteFooter } from "./components/common/SiteInfo";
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

export function App() {
  const { user, loading, login, signup, logout, clearUser,
    emailRecovery, recoveryCode, setRecoveryCode } = useAuth();
  const { page, navigate } = usePage(loading);
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const { criteria, setCriteria } = useCriteria(user);
  const { stages, error, isStreaming, startStream, cancelStream } =
    useWorkflowStream();
  const [view, setView] = useState<AppView>("overview");
  const [currentResult, setCurrentResult] = useState<Decision | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (page !== "/sign-in") setPasswordUpdated(false);
    if (user && (page === "/sign-in" || page === "/create-account")) {
      navigate("/", true);
    }
  }, [page, user]);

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
        // The streaming API returns the analysis without repeating the input fields.
        setCurrentResult({
          ...analysisResult,
          topic: analysisResult.topic ?? data.topic,
          criteria: analysisResult.criteria ?? data.criteria,
        });
        if (user) sessionStorage.removeItem("counterpoint-draft-" + user.id);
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

  const back = () => navigate("/");
  const explore = () => navigate("/sample");
  const signIn = () => navigate(user ? "/" : "/sign-in");
  const start = () => {
    if (user) handleNewDecision();
    navigate(user ? "/" : "/create-account");
  };
  const footer = <SiteFooter navigate={navigate} />;
  if (recoveryCode) {
    return (
      <main className="pub-shell">
        <section className="pub-info">
          <h1>Save your recovery code</h1>
          <p>Store this code in your password manager now. It is shown only once. Anyone with it can reset your password.</p>
          <code style={{ userSelect: "all", overflowWrap: "anywhere" }}>{recoveryCode}</code>
          <p>Use it under Forgot password within a year. Changing or resetting your password replaces this code.</p>
          <button className="start-button" onClick={() => setRecoveryCode(undefined)}>Continue</button>
        </section>
      </main>
    );
  }
  if (page === "/terms" || page === "/privacy" || page === "/contact") {
    return (
      <>
        <InfoView page={page} onBack={back} />
        {footer}
      </>
    );
  }
  if (page === "/sample") {
    return (
      <>
        <SampleBriefView onBack={back} onStartDecision={start} onSignIn={signIn} signedIn={!!user} />
        {footer}
      </>
    );
  }
  if (page === "/reset-password" || page === "/forgot-password" || (!user && page !== "/")) {
    return (
      <>
        <AuthView
          page={page}
          navigate={navigate}
          onBack={back}
          onExploreSample={explore}
          passwordUpdated={passwordUpdated}
          emailRecovery={emailRecovery}
          onReset={(code) => {
            setRecoveryCode(code);
            clearUser();
            setView("overview");
            setCurrentResult(null);
            setPasswordUpdated(true);
            navigate("/sign-in", true);
          }}
          authenticate={async (email, password) => {
            await (page === "/create-account" ? signup : login)(email, password);
            setCurrentResult(null);
            setView(page === "/create-account" ? "form" : "overview");
            navigate("/", true);
          }}
        />
        {footer}
      </>
    );
  }
  if (!user) {
    return (
      <>
        <LandingView onSignIn={signIn} onStartDecision={start} onExploreSample={explore} />
        {footer}
      </>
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
                ? "Analysing..."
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
          <AccountView user={user} onRecoveryCode={setRecoveryCode} onDeleted={clearUser} />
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
              onCriteria={setCriteria}
              onOpenDecision={handleOpenDecision}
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
          <ResultsBrief decision={currentResult} onNewDecision={handleNewDecision} />
        )}
        {footer}
      </main>

      <MobileNav
        activeSection={activeSection}
        disabled={isStreaming}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
