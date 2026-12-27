import { LayoutDashboard, Plus, History, Brain, Settings, LogOut } from "lucide-react";
import type { User } from "../../types";
import { ThemeToggle } from "../common/ThemeToggle";

export type NavSection =
  | "overview"
  | "form"
  | "history"
  | "learning"
  | "account";

interface SidebarProps {
  user: User;
  criteria: string[];
  activeSection: NavSection;
  disabled?: boolean;
  onNavigate: (section: NavSection) => void;
  onLogout: () => void;
  onEditCriteria?: () => void;
}

export function Sidebar({
  user,
  criteria,
  activeSection,
  disabled = false,
  onNavigate,
  onLogout,
  onEditCriteria,
}: SidebarProps) {
  return (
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
      <nav className="sidebar-nav" aria-label="Primary navigation">
        <button
          type="button"
          className={`nav-item ${activeSection === "overview" ? "active" : ""}`}
          onClick={() => onNavigate("overview")}
          disabled={disabled}
        >
          <LayoutDashboard size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>Overview</span>
        </button>
        <button
          type="button"
          className={`nav-item ${activeSection === "form" ? "active" : ""}`}
          onClick={() => onNavigate("form")}
          disabled={disabled}
        >
          <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>New decision</span>
        </button>
        <button
          type="button"
          className={`nav-item ${activeSection === "history" ? "active" : ""}`}
          onClick={() => onNavigate("history")}
          disabled={disabled}
        >
          <History size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>Decision history</span>
        </button>
        <button
          type="button"
          className={`nav-item ${activeSection === "learning" ? "active" : ""}`}
          onClick={() => onNavigate("learning")}
          disabled={disabled}
        >
          <Brain size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>Outcomes & learning</span>
        </button>
        <button
          type="button"
          className={`nav-item ${activeSection === "account" ? "active" : ""}`}
          onClick={() => onNavigate("account")}
          disabled={disabled}
        >
          <Settings size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>Account settings</span>
        </button>
      </nav>

      <div className="side-label criteria-label">
        Your criteria
        {onEditCriteria && (
          <button
            type="button"
            className="tiny-button"
            onClick={onEditCriteria}
            aria-label="Edit criteria"
          >
            Edit
          </button>
        )}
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
        <span className="user-email" title={user.email}>
          {user.email}
        </span>
        <div className="sidebar-footer-actions">
          <ThemeToggle />
          <button
            type="button"
            className="tiny-button logout-button"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={13} strokeWidth={1.75} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
