import { useState } from "react";
import { ThemeToggle } from "../common/ThemeToggle";
import { AuthForm } from "./AuthForm";

export function AuthView({ onBack }: { onBack?: () => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");

  return (
    <section className="auth-view" id="auth-view">
      {onBack && (
        <button type="button" className="auth-back pub-link" onClick={onBack}>
          ← Back to overview
        </button>
      )}
      <div className="auth-panel">
        <ThemeToggle className="auth-theme-toggle" />
        <div className="brand auth-brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4.5 7.5h13m0 0-3-3m3 3-3 3M19.5 16.5h-13m0 0 3-3m-3 3 3 3" />
            </svg>
          </span>
          <span>Counterpoint</span>
        </div>
        <div className="eyebrow">
          <span className="pulse"></span> YOUR DECISION WORKSPACE
        </div>
        <h1 id="auth-title">{mode === "login" ? "Welcome back." : "Create your account."}</h1>
        <p className="auth-intro" id="auth-intro">
          {mode === "login"
            ? "Sign in to continue to your saved decisions."
            : "Start your private decision workspace."}
        </p>
        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button
            type="button"
            role="tab"
            data-auth-mode="login"
            aria-selected={mode === "login"}
            onClick={() => setMode("login")}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            data-auth-mode="signup"
            aria-selected={mode === "signup"}
            onClick={() => setMode("signup")}
          >
            Create account
          </button>
        </div>
        <AuthForm mode={mode} />
        <p className="auth-security">
          Your decisions stay in your private workspace. Passwords are securely hashed.
        </p>
      </div>
    </section>
  );
}
