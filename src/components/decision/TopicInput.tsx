import { useState, useEffect, useRef } from "react";
import type { ChangeEvent } from "react";
import { apiRequest } from "../../lib/api";
import type { Decision } from "../../types";

interface TopicInputProps {
  value: string;
  onChange: (value: string) => void;
  userId: number | null;
  onOpenDecision: (decision: Decision) => void;
}

interface RelatedMatch {
  id: number;
  topic: string;
  similarity: number;
}

export function TopicInput({ value, onChange, userId, onOpenDecision }: TopicInputProps) {
  const [openError, setOpenError] = useState("");
  const [relatedMatches, setRelatedMatches] = useState<RelatedMatch[]>([]);
  const [showRelated, setShowRelated] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);
  const versionRef = useRef(0);

  useEffect(() => {
    setShowRelated(false);
    setOpenError("");
    const version = ++versionRef.current;
    if (!userId || value.trim().length < 12) {
      return;
    }

    window.clearTimeout(timerRef.current);

    timerRef.current = window.setTimeout(async () => {
      try {
        const data = await apiRequest<{ matches: RelatedMatch[] }>(
          "/api/insights/similar",
          {
            method: "POST",
            body: JSON.stringify({ topic: value.trim() }),
          }
        );

        if (version === versionRef.current && data.matches.length > 0) {
          setRelatedMatches(data.matches);
          setShowRelated(true);
        }
      } catch {
        // Related decisions are optional
      }
    }, 600);

    return () => window.clearTimeout(timerRef.current);
  }, [value, userId]);

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
  };

  return (
    <>
      <label className="field-label" htmlFor="topic">
        Describe the decision you're facing
      </label>
      <textarea
        id="topic"
        rows={3}
        maxLength={1200}
        placeholder="e.g. Should I leave my stable job to join an early-stage startup?"
        value={value}
        onChange={handleChange}
      />
      {showRelated && (
        <div className="related-decisions" aria-live="polite">
          <span className="argument-label">RELATED SAVED DECISIONS</span>
          {relatedMatches.map((match) => (
            <button
              key={match.id}
              type="button"
              data-related={match.id}
              onClick={async () => {
                try {
                  onOpenDecision(await apiRequest<Decision>("/api/decisions/" + match.id));
                } catch {
                  setOpenError("Could not open that saved decision.");
                }
              }}
            >
              {match.topic} <span>→</span>
            </button>
          ))}
          <small>Matched by shared words in your saved topics.</small>
          {openError && <p role="alert">{openError}</p>}
        </div>
      )}
      <div className="input-meta">
        <span>
          Be as specific as you like. Your topic is sent to the AI and search
          providers to generate this analysis.
        </span>
        <span id="char-count">
          {value.length} / 1200
        </span>
      </div>
    </>
  );
}
