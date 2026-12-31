import { useState } from "react";
import type { ChangeEvent } from "react";
import { apiRequest } from "../../lib/api";

interface OptionsInputProps {
  value: string;
  onChange: (value: string) => void;
  topic: string;
  criteria: string[];
  onUseFraming?: (options: string[]) => void;
}

export function OptionsInput({
  value,
  onChange,
  topic,
  criteria,
  onUseFraming,
}: OptionsInputProps) {
  const [framingLoading, setFramingLoading] = useState(false);
  const [framingError, setFramingError] = useState("");
  const [showFramingDialog, setShowFramingDialog] = useState(false);
  const [framingSuggestions, setFramingSuggestions] = useState("");
  const [editedOptions, setEditedOptions] = useState("");

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
  };

  const handleSuggestOptions = async () => {
    if (!topic.trim() || criteria.length === 0) {
      setFramingError("Add a decision topic and at least one criterion first.");
      return;
    }

    setFramingLoading(true);
    setFramingError("");
    setShowFramingDialog(true);
    setFramingSuggestions("Thinking...");

    try {
      const data = await apiRequest<{
        decision_frame: string;
        suggested_options: string[];
      }>("/api/frame", {
        method: "POST",
        body: JSON.stringify({ topic: topic.trim(), criteria }),
      });

      setFramingSuggestions(data.decision_frame);
      setEditedOptions(data.suggested_options.join("\n"));
    } catch (err) {
      setFramingError(
        err instanceof Error ? err.message : "Could not generate suggestions."
      );
      setShowFramingDialog(false);
    } finally {
      setFramingLoading(false);
    }
  };

  const handleUseOptions = () => {
    const lines = editedOptions
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    onChange(lines.join("\n"));
    if (onUseFraming) {
      onUseFraming(lines);
    }
    setShowFramingDialog(false);
  };

  return (
    <div className="decision-setup">
      <div className="setup-heading">
        <span className="setup-index">A</span>
        <div>
          <strong>Name the paths you're weighing</strong>
          <small>
            Optional. Add 2–5 options, one per line. If left blank, the analysis
            compares proceeding with the proposed choice against not proceeding.
          </small>
        </div>
      </div>
      <div className="option-fields">
        <textarea
          id="options-input"
          rows={3}
          maxLength={510}
          placeholder="Option A&#10;Option B&#10;Wait and do nothing for now"
          value={value}
          onChange={handleChange}
        />
        <button
          type="button"
          className="text-btn frame-suggest"
          id="suggest-options"
          onClick={handleSuggestOptions}
          disabled={framingLoading}
        >
          {framingLoading
            ? "Generating suggestions..."
            : "Not sure about the options? Suggest paths →"}
        </button>
      </div>

      {!showFramingDialog && framingError && <p className="form-error" role="alert">{framingError}</p>}
      {showFramingDialog && (
        <dialog open className="frame-dialog">
          <div className="dialog-card">
            <button
              type="button"
              className="dialog-close"
              onClick={() => setShowFramingDialog(false)}
              aria-label="Close"
            >
              ×
            </button>
            <span className="eyebrow">SUGGESTED PATHS</span>
            <h2 id="frame-title">Ways to frame this decision</h2>
            <div id="frame-results">
              <p className="scorecard-note">{framingSuggestions}</p>
            </div>
            <label htmlFor="frame-options" className="field-label">
              Suggested options — edit before using
            </label>
            <textarea
              id="frame-options"
              rows={4}
              maxLength={510}
              value={editedOptions}
              onChange={(e) => setEditedOptions(e.target.value)}
            />
            {framingError && (
              <div className="auth-error" role="alert">
                {framingError}
              </div>
            )}
            <div className="dialog-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() => setShowFramingDialog(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="save-button"
                disabled={framingLoading}
                onClick={handleUseOptions}
              >
                Use these options
              </button>
            </div>
            <p className="help-note">
              These are AI-suggested starting points, not verified facts. Review
              and edit them before running the analysis.
            </p>
          </div>
        </dialog>
      )}
    </div>
  );
}
