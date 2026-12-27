import { LayoutDashboard, Plus, History, Brain, Settings } from "lucide-react";
import type { NavSection } from "./Sidebar";

interface MobileNavProps {
  activeSection: NavSection;
  disabled?: boolean;
  onNavigate: (section: NavSection) => void;
}

const items: {
  section: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { section: "overview", label: "Overview", icon: LayoutDashboard },
  { section: "form", label: "New", icon: Plus },
  { section: "history", label: "History", icon: History },
  { section: "learning", label: "Learning", icon: Brain },
  { section: "account", label: "Account", icon: Settings },
];

export function MobileNav({
  activeSection,
  disabled = false,
  onNavigate,
}: MobileNavProps) {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {items.map(({ section, label, icon: Icon }) => (
        <button
          key={section}
          type="button"
          className={`mobile-nav-item ${activeSection === section ? "active" : ""}`}
          onClick={() => onNavigate(section)}
          disabled={disabled}
        >
          <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
