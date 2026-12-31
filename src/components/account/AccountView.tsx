import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { User, QuotaResponse } from "../../types";
import { apiRequest } from "../../lib/api";
import { useTheme } from "../../hooks/useTheme";

interface AccountViewProps {
  user: User;
  onDeleted: () => void;
  onRecoveryCode: (code?: string) => void;
}

export function AccountView({ user, onDeleted, onRecoveryCode }: AccountViewProps) {
  const { theme, setTheme } = useTheme();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [exportMsg, setExportMsg] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteEmail, setDeleteEmail] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [quota, setQuota] = useState<QuotaResponse | null>(null);

  useEffect(() => {
    apiRequest<QuotaResponse>("/api/quota")
      .then(setQuota)
      .catch(() => {});
  }, []);

  const analysisQuota = quota?.quotas["decision-analysis"];
  const framingQuota = quota?.quotas["decision-framing"];
  const scenarioQuota = quota?.quotas["scenario-reassessment"];
  const learningQuota = quota?.quotas["learning-review"];

  const handlePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ ok: false, text: "New passwords do not match." });
      return;
    }
    setPasswordBusy(true);
    try {
      const data = await apiRequest<{ recovery_code?: string }>("/api/auth/password", {
        method: "POST",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      setPasswordMsg({ ok: true, text: "Password updated. Other sessions were signed out." });
      onRecoveryCode(data.recovery_code);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Could not update password.",
      });
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleExport = async () => {
    setExportBusy(true);
    setExportMsg("");
    try {
      const data = await apiRequest<Record<string, unknown>>("/api/me/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `counterpoint-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setExportMsg("Export downloaded.");
    } catch (err) {
      setExportMsg(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExportBusy(false);
    }
  };

  const handleDelete = async () => {
    setDeleteError("");
    if (deleteEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
      setDeleteError("Enter your account email exactly to confirm.");
      return;
    }
    setDeleteBusy(true);
    try {
      await apiRequest("/api/me", { method: "DELETE" });
      onDeleted();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Deletion failed.");
      setDeleteBusy(false);
    }
  };

  return (
    <section className="account-view">
      <div className="page-heading">
        <span className="eyebrow">ACCOUNT &amp; SETTINGS</span>
        <h2>Account & settings</h2>
        <p className="muted-copy">
          Manage your credentials, theme preference, usage quotas, and
          personal data.
        </p>
      </div>

      <div className="account-grid">
        <section className="lifecycle-card">
          <span className="argument-label">PROFILE &amp; APPEARANCE</span>
          <div className="account-row">
            <div>
              <span className="account-row-label">Account email</span>
              <strong>{user.email}</strong>
            </div>
          </div>
          <div className="account-row">
            <div>
              <span className="account-row-label">Theme preference</span>
              <div className="theme-picker" role="radiogroup" aria-label="Theme">
                <button
                  type="button"
                  role="radio"
                  aria-checked={theme === "light"}
                  className={theme === "light" ? "is-active" : ""}
                  onClick={() => setTheme("light")}
                >
                  Warm Ivory (Editorial)
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={theme === "dark"}
                  className={theme === "dark" ? "is-active" : ""}
                  onClick={() => setTheme("dark")}
                >
                  Deep Ink (Dark)
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="lifecycle-card">
          <span className="argument-label">CHANGE PASSWORD</span>
          <form className="account-form" onSubmit={handlePassword}>
            <label>
              <span>Current password</span>
              <input
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </label>
            <label>
              <span>New password</span>
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </label>
            <label>
              <span>Confirm new password</span>
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>
            {passwordMsg && (
              <p className={passwordMsg.ok ? "account-ok" : "form-error"} role="status">
                {passwordMsg.text}
              </p>
            )}
            <div className="dialog-actions">
              <button type="submit" className="save-button" disabled={passwordBusy}>
                {passwordBusy ? "Updating…" : "Update password"}
              </button>
            </div>
          </form>
          <p className="help-note">Use at least 12 characters. Other signed-in sessions will be signed out.</p>
        </section>

        <section className="lifecycle-card">
          <span className="argument-label">USAGE QUOTAS</span>
          {quota ? (
            <div className="quota-grid">
              {(
                [
                  ["Full analyses", analysisQuota, "/ hr"],
                  ["Framing suggestions", framingQuota, "/ hr"],
                  ["Scenario checks", scenarioQuota, "/ hr"],
                  ["Learning reviews", learningQuota, "/ day"],
                ] as const
              ).map(([label, bucket, window]) =>
                bucket ? (
                  <div className="quota-item" key={label}>
                    <span>{label}</span>
                    <strong>
                      {bucket.remaining} of {bucket.limit} {window}
                    </strong>
                  </div>
                ) : null,
              )}
            </div>
          ) : (
            <p className="muted-copy">Loading quotas…</p>
          )}
        </section>

        <section className="lifecycle-card">
          <span className="argument-label">PRIVACY &amp; DATA EXPORT</span>
          <p className="account-desc">
            Personal context is excluded from web search. Attached images are
            analysed once and discarded.
          </p>
          <div className="dialog-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={handleExport}
              disabled={exportBusy}
            >
              {exportBusy ? "Preparing…" : "Export personal data (JSON)"}
            </button>
          </div>
          {exportMsg && <p className="account-ok" role="status">{exportMsg}</p>}
        </section>

        <section className="lifecycle-card account-danger-card">
          <span className="argument-label">DELETE ACCOUNT</span>
          <p className="account-desc">
            Permanently removes your account, saved decisions, and recorded
            outcomes.
          </p>
          <div className="dialog-actions">
            <button
              type="button"
              className="secondary-button account-danger"
              onClick={() => setDeleteOpen(true)}
            >
              Delete account
            </button>
          </div>
        </section>
      </div>

      {deleteOpen && (
        <div className="pub-overlay" role="dialog" aria-modal="true" onClick={() => setDeleteOpen(false)}>
          <div className="pub-overlay-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="pub-headline" style={{ fontSize: 24 }}>Confirm account deletion</h2>
            <p className="account-desc">
              This action cannot be undone. Export your JSON archive first if
              you want a local copy.
            </p>
            <label className="account-form" style={{ marginTop: 14 }}>
              <span>Type {user.email} to confirm</span>
              <input
                type="email"
                value={deleteEmail}
                onChange={(e) => setDeleteEmail(e.target.value)}
                autoComplete="off"
              />
            </label>
            {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
            <div className="dialog-actions">
              <button type="button" className="cancel-button" onClick={() => setDeleteOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="save-button account-danger-solid"
                onClick={handleDelete}
                disabled={deleteBusy}
              >
                {deleteBusy ? "Deleting…" : "Permanently delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
