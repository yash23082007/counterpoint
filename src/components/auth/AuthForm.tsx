import { useState } from "react";
import type { FormEvent } from "react";
import type { AuthPage } from "../../hooks/usePage";
import { apiRequest } from "../../lib/api";

export interface AuthFormProps {
  page: AuthPage;
  navigate: (page: AuthPage, replace?: boolean) => void;
  authenticate: (email: string, password: string) => Promise<void>;
  onReset: () => void;
}

const labels = {
  "/sign-in": "Sign in",
  "/create-account": "Create account",
  "/forgot-password": "Send reset link",
  "/reset-password": "Reset password",
};

function PasswordField({ label, name, newPassword }: {
  label: string;
  name: string;
  newPassword: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const hint = newPassword && name === "password";
  return (
    <div className="auth-field">
      <label htmlFor={`auth-${name}`}>{label}</label>
      <div className="auth-input-wrap">
        <input
          id={`auth-${name}`}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={newPassword ? "new-password" : "current-password"}
          required
          minLength={newPassword ? 12 : 1}
          maxLength={128}
          aria-describedby={hint ? "password-hint" : undefined}
        />
        <button
          type="button"
          className="password-toggle"
          aria-label={`${visible ? "Hide" : "Show"} ${name === "password" ? "password" : "confirmation password"}`}
          onClick={() => setVisible(!visible)}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {hint && <small id="password-hint">Use 12–128 characters.</small>}
    </div>
  );
}

export function AuthForm({ page, navigate, authenticate, onReset }: AuthFormProps) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const forgot = page === "/forgot-password";
  const reset = page === "/reset-password";
  const newPassword = reset || page === "/create-account";
  const token = reset ? new URLSearchParams(location.hash.slice(1)).get("token") : null;
  const missingToken = reset && !token?.match(/^[\w-]{43}$/);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    function invalid(name: string, message: string) {
      setError(message);
      form.querySelector<HTMLInputElement>(`[name="${name}"]`)?.focus();
    }
    if (!reset && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || form.querySelector("input[type=email]:invalid"))) {
      return invalid("email", "Enter a valid email address.");
    }
    if (!forgot && !password) return invalid("password", "Enter your password.");
    if (newPassword && password.length < 12) {
      return invalid("password", "Use at least 12 characters for your password.");
    }
    if (newPassword && password !== fields.get("confirm-password")) {
      return invalid("confirm-password", "Passwords do not match.");
    }

    setError("");
    setLoading(true);
    try {
      if (forgot) {
        await apiRequest("/api/auth/forgot-password", {
          method: "POST", body: JSON.stringify({ email }),
        });
        setSent(true);
      } else if (reset) {
        await apiRequest("/api/auth/reset-password", {
          method: "POST", body: JSON.stringify({ token, password }),
        });
        onReset();
      } else {
        await authenticate(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form id="auth-form" noValidate onSubmit={handleSubmit} onInput={() => setError("")}>
      {forgot && <h2>Forgot password?</h2>}
      {reset && <h2>Choose a new password</h2>}
      {sent ? (
        <p role="status">If an account matches that address, a reset link will arrive by email. It expires in 30 minutes. Check your spam folder too.</p>
      ) : missingToken ? (
        <p role="alert">This reset link is incomplete or invalid.</p>
      ) : (
        <>
          {!reset && (
            <div className="auth-field">
              <label htmlFor="auth-email">Email address</label>
              <input id="auth-email" name="email" type="email" autoComplete="email"
                required maxLength={254} placeholder="you@example.com" />
            </div>
          )}
          {!forgot && <PasswordField label={reset ? "New password" : "Password"} name="password" newPassword={newPassword} />}
          {newPassword && <PasswordField label="Confirm password" name="confirm-password" newPassword />}
          {page === "/sign-in" && (
            <button type="button" className="pub-link" onClick={() => navigate("/forgot-password")}>
              Forgot password?
            </button>
          )}
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="start-button auth-submit" type="submit" disabled={loading}>
            <span className="button-copy">{loading ? "Please wait..." : labels[page]}</span>
            <span className="button-arrow" aria-hidden="true">→</span>
          </button>
        </>
      )}
      {reset && <button type="button" className="pub-link" onClick={() => navigate("/forgot-password", true)}>Request a new link</button>}
      {(forgot || reset) && <button type="button" className="pub-link" onClick={() => navigate("/sign-in", true)}>Back to sign in</button>}
    </form>
  );
}
