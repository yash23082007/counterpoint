import { useState } from "react";
import authImage from "../../assets/auth-side.png";
import { ThemeToggle } from "../common/ThemeToggle";
import { FulcrumLogo } from "../landing/LandingView";
import { AuthForm } from "./AuthForm";
import "../../styles/public.css";

interface AuthViewProps {
  onBack?: () => void;
  onExploreSample?: () => void;
}

export function AuthView({ onBack, onExploreSample }: AuthViewProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");

  return (
    <div className="pub-shell pub-auth">
      <header className="pub-header">
        <FulcrumLogo onClick={onBack} />
        <div className="pub-header-actions">
          {onExploreSample && (
            <button type="button" className="pub-link" onClick={onExploreSample}>
              Explore sample brief
            </button>
          )}
          <ThemeToggle className="pub-theme" />
        </div>
      </header>

      <main className="pub-auth-main">
        <section className="pub-auth-identity">
          <div className="pub-auth-image-card">
            <img
              src={authImage}
              alt="Brass balance scale and dossier on warm ivory stone"
            />
            <div className="pub-auth-image-body">
              <h1 className="pub-headline">
                A quiet studio for <em className="pub-serif-em">serious</em>{" "}
                decisions.
              </h1>
              <p>
                Email and password authentication with HttpOnly sessions.
                Private decision context is never sent to web search.
              </p>
            </div>
          </div>
        </section>

        <section className="pub-auth-card-wrap">
          <div className="pub-card pub-auth-card">
            <div className="pub-auth-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={mode === "login" ? "is-active" : ""}
                onClick={() => setMode("login")}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                className={mode === "signup" ? "is-active" : ""}
                onClick={() => setMode("signup")}
              >
                Create account
              </button>
            </div>
            <AuthForm mode={mode} />
            <p className="pub-auth-note">
              Sessions use HttpOnly expiring cookies. Passwords can be updated
              inside Account settings.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
