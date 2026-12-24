import { useAuth } from "./hooks/useAuth";
import { AuthView } from "./components/auth/AuthView";
import "./styles/main.css";

export function App() {
  const { user, loading } = useAuth();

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
        {/* Sidebar navigation will be added next */}
        <div className="sidebar-footer">
          <span className="user-email">{user.email}</span>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Decisions <span>/</span> <b>New decision</b>
          </div>
        </header>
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
            Put a real decision on trial. The team compares each path against your criteria
            before a judge weighs the trade-offs.
          </p>
        </section>
        {/* Decision form and other views will be added next */}
      </main>
    </div>
  );
}
