import { LayoutDashboard, Plus, History } from "lucide-react";
import type { NavSection } from "./Sidebar";

interface MobileNavProps {
  activeSection: NavSection;
  disabled?: boolean;
  onNavigate: (section: NavSection) => void;
}

export function MobileNav({
  activeSection,
  disabled = false,
  onNavigate,
}: MobileNavProps) {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      <button
        type="button"
        className={`mobile-nav-item ${activeSection === "overview" ? "active" : ""}`}
        onClick={() => onNavigate("overview")}
        disabled={disabled}
      >
        <LayoutDashboard size={18} strokeWidth={1.6} aria-hidden="true" />
        <span>Overview</span>
      </button>
      <button
        type="button"
        className={`mobile-nav-item ${activeSection === "form" ? "active" : ""}`}
        onClick={() => onNavigate("form")}
        disabled={disabled}
      >
        <Plus size={18} strokeWidth={1.6} aria-hidden="true" />
        <span>New</span>
      </button>
      <button
        type="button"
        className={`mobile-nav-item ${activeSection === "history" ? "active" : ""}`}
        onClick={() => onNavigate("history")}
        disabled={disabled}
      >
        <History size={18} strokeWidth={1.6} aria-hidden="true" />
        <span>History</span>
      </button>
    </nav>
  );
}
