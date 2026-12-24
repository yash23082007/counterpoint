import { useState } from "react";
import type { ChangeEvent } from "react";
import { apiRequest } from "../../lib/api";

interface RevisitDatePickerProps {
  decisionId: number;
  initialDate?: number | null;
  onUpdate?: (date: number | null) => void;
}

export function RevisitDatePicker({
  decisionId,
  initialDate,
  onUpdate,
}: RevisitDatePickerProps) {
  const [date, setDate] = useState(() => {
    if (!initialDate) return "";
    const d = new Date(initialDate * 1000);
    return d.toISOString().split("T")[0];
  });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  const handleDateChange = (e: ChangeEvent<HTMLInputElement>) => {
    setDate(e.target.value);
  };

  const handleSave = async () => {
    setSaving(true);
    setStatus("");

    try {
      const timestamp = date
        ? Math.floor(new Date(date).getTime() / 1000)
        : null;

      await apiRequest(`/api/decisions/${decisionId}/revisit`, {
        method: "PATCH",
        body: JSON.stringify({ revisit_at: timestamp }),
      });

      setStatus(date ? "Revisit date saved." : "Revisit date cleared.");
      if (onUpdate) {
        onUpdate(timestamp);
      }
    } catch (err) {
      setStatus(
        err instanceof Error ? err.message : "Could not save revisit date."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setDate("");
    setSaving(true);
    setStatus("");

    try {
      await apiRequest(`/api/decisions/${decisionId}/revisit`, {
        method: "PATCH",
        body: JSON.stringify({ revisit_at: null }),
      });

      setStatus("Revisit date cleared.");
      if (onUpdate) {
        onUpdate(null);
      }
    } catch (err) {
      setStatus(
        err instanceof Error ? err.message : "Could not clear revisit date."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="revisit-row">
      <label htmlFor="revisit-date">
        Set a revisit date{" "}
        <span>(optional — no reminder emails are sent)</span>
      </label>
      <div className="revisit-controls">
        <input
          type="date"
          id="revisit-date"
          value={date}
          onChange={handleDateChange}
        />
        <button
          type="button"
          className="secondary-button"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? "Saving..." : "Save"}
        </button>
        {date && (
          <button
            type="button"
            className="secondary-button"
            onClick={handleClear}
            disabled={saving}
          >
            Clear
          </button>
        )}
        {status && (
          <span id="revisit-status" role="status">
            {status}
          </span>
        )}
      </div>
      <small>
        A revisit date marks when you plan to review this decision. It appears
        in your decision history but does not trigger notifications.
      </small>
    </div>
  );
}
