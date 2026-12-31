import authImage from "../../assets/auth-side.png";
import { ThemeToggle } from "../common/ThemeToggle";
import { FulcrumLogo } from "../landing/LandingView";
import { AuthForm, type AuthFormProps } from "./AuthForm";
import "../../styles/public.css";

interface AuthViewProps extends AuthFormProps {
  onBack: () => void;
  onExploreSample: () => void;
  passwordUpdated: boolean;
}

export function AuthView({ onBack, onExploreSample, passwordUpdated, ...form }: AuthViewProps) {
  const { page, navigate } = form;

  return (
    <div className="pub-shell pub-auth">
      <header className="pub-header">
        <FulcrumLogo onClick={onBack} />
        <div className="pub-header-actions">
          <button type="button" className="pub-link" onClick={onExploreSample}>
            Explore sample brief
          </button>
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
          <button type="button" className="pub-link pub-back" onClick={onBack}>
            ← Back to overview
          </button>
          <div className="pub-card pub-auth-card">
            {(page === "/sign-in" || page === "/create-account") && (
              <div className="pub-auth-tabs" role="tablist" aria-label="Authentication mode">
                {(["/sign-in", "/create-account"] as const).map((path) => (
                  <button
                    key={path}
                    type="button"
                    role="tab"
                    aria-selected={page === path}
                    className={page === path ? "is-active" : ""}
                    onClick={() => navigate(path)}
                  >
                    {path === "/sign-in" ? "Sign in" : "Create account"}
                  </button>
                ))}
              </div>
            )}
            {passwordUpdated && page === "/sign-in" && (
              <p role="status" className="pub-auth-note">Password updated. Sign in with your new password.</p>
            )}
            <AuthForm key={page} {...form} />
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
