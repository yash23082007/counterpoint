import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { apiRequest } from "../../lib/api";
import type { Outcome } from "../../types";

interface OutcomeCaptureProps {
  decisionId: number;
  initialOutcome?: Outcome;
  onUpdate?: (outcome: Outcome) => void;
}

export function OutcomeCapture({
  decisionId,
  initialOutcome,
  onUpdate,
}: OutcomeCaptureProps) {
  const [choice, setChoice] = useState(initialOutcome?.choice ?? "");
  const [notes, setNotes] = useState(initialOutcome?.notes ?? "");
  const [usefulness, setUsefulness] = useState<"yes" | "partly" | "no" | "">(
    initialOutcome?.usefulness ?? ""
  );
  const [sourceTrust, setSourceTrust] = useState<number | null>(
    initialOutcome?.source_trust ?? null
  );
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    if (!choice.trim()) {
      setStatus("Enter what you chose.");
      return;
    }

    setSaving(true);
    setStatus("");

    try {
      await apiRequest(`/api/decisions/${decisionId}/outcome`, {
        method: "PATCH",
        body: JSON.stringify({
          choice: choice.trim(),
          notes: notes.trim() || undefined,
          usefulness: usefulness || undefined,
          source_trust: sourceTrust,
        }),
      });

      const outcome: Outcome = {
        choice: choice.trim(),
        notes: notes.trim() || undefined,
        usefulness: usefulness || undefined,
        source_trust: sourceTrust,
        updated_at: Math.floor(Date.now() / 1000),
      };

      setStatus("Outcome saved.");
      if (onUpdate) {
        onUpdate(outcome);
      }
    } catch (err) {
      setStatus(
        err instanceof Error ? err.message : "Could not save outcome."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="outcome-card">
      <span className="argument-label">RECORD THE OUTCOME</span>
      <p>
        What did you choose? How did it turn out? Recording outcomes helps you
        learn from past decisions.
      </p>

      <form onSubmit={handleSubmit}>
        <label htmlFor="outcome-choice">
          What did you choose? <span>(required)</span>
        </label>
        <input
          id="outcome-choice"
          type="text"
          maxLength={200}
          placeholder="e.g. I accepted the promotion and moved"
          value={choice}
          onChange={(e) => setChoice(e.target.value)}
          required
        />

        <label htmlFor="outcome-notes">
          What happened? <span>(optional)</span>
        </label>
        <textarea
          id="outcome-notes"
          rows={4}
          maxLength={2000}
          placeholder="Describe what happened after you made the decision..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="outcome-ratings">
          <div>
            <label htmlFor="outcome-usefulness">
              Was this analysis useful?
            </label>
            <select
              id="outcome-usefulness"
              value={usefulness}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setUsefulness(e.target.value as "yes" | "partly" | "no" | "")
              }
            >
              <option value="">Select...</option>
              <option value="yes">Yes, very helpful</option>
              <option value="partly">Partly helpful</option>
              <option value="no">Not helpful</option>
            </select>
          </div>

          <div>
            <label htmlFor="outcome-trust">
              How much did you trust the sources? (1-5)
            </label>
            <select
              id="outcome-trust"
              value={sourceTrust ?? ""}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setSourceTrust(
                  e.target.value ? Number(e.target.value) : null
                )
              }
            >
              <option value="">Not rated</option>
              <option value="1">1 - Very skeptical</option>
              <option value="2">2 - Somewhat skeptical</option>
              <option value="3">3 - Neutral</option>
              <option value="4">4 - Mostly trusted</option>
              <option value="5">5 - Fully trusted</option>
            </select>
          </div>
        </div>

        <div className="outcome-actions">
          <button
            type="submit"
            className="save-button"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save outcome"}
          </button>
          {status && <span role="status">{status}</span>}
        </div>
      </form>
    </div>
  );
}
