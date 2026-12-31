import { useState } from "react";
import type { FormEvent } from "react";
import type { Decision, User } from "../../types";
import { useDraft } from "../../hooks/useDraft";
import { TopicInput } from "./TopicInput";
import { OptionsInput } from "./OptionsInput";
import { CriteriaWeightSelector } from "./CriteriaWeightSelector";
import { VisualAttachment } from "./VisualAttachment";
import { DocumentAttachment } from "./DocumentAttachment";
import { QuotaDisplay } from "./QuotaDisplay";

interface DecisionFormProps {
  user: User;
  criteria: string[];
  onCriteria: (criteria: string[]) => void;
  onOpenDecision: (decision: Decision) => void;
  onSubmit: (data: DecisionSubmitData) => void;
}

export interface DecisionSubmitData {
  topic: string;
  criteria: string[];
  options: string[];
  mind_changer: string;
  context: string;
  weights: Record<string, number>;
  image_data?: string;
  image_mime?: string;
  image_name?: string;
}

type SetupMode = "quick" | "full";

export function DecisionForm({ user, criteria, onCriteria, onOpenDecision, onSubmit }: DecisionFormProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const [criteriaError, setCriteriaError] = useState("");
  const { draft, saveDraft } = useDraft(user);
  const [mode, setMode] = useState<SetupMode>("quick");
  const [error, setError] = useState("");

  const [imageData, setImageData] = useState<{
    imageData: string;
    imageMime: string;
    imageName: string;
  } | null>(null);

  const handleTopicChange = (topic: string) => {
    saveDraft({ topic });
  };

  const handleOptionsChange = (options: string) => {
    saveDraft({ options });
  };

  const handleMindChangerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    saveDraft({ mindChanger: e.target.value });
  };

  const handleContextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    saveDraft({ context: e.target.value });
  };

  const handleWeightChange = (criterion: string, weight: number) => {
    saveDraft({ weights: { ...draft.weights, [criterion]: weight } });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (editing !== null) {
      setCriteriaError("Save or cancel your criteria edits before starting.");
      return;
    }

    const topic = draft.topic.trim();
    if (topic.length < 12) {
      setError("Add a little more detail to the decision topic.");
      return;
    }

    if (criteria.length === 0) {
      setError("Add at least one decision criterion in the sidebar.");
      return;
    }

    const optionLines = draft.options
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if (optionLines.length === 1 || optionLines.length > 5 || optionLines.some(line => line.length > 100)) {
      setError("Add 2–5 options of up to 100 characters each, or leave them blank.");
      return;
    }

    const uniqueOptions = Array.from(
      new Set(optionLines.map((opt) => opt.toLowerCase()))
    );
    if (uniqueOptions.length !== optionLines.length) {
      setError("Options must be distinct.");
      return;
    }

    const weights: Record<string, number> = {};
    criteria.forEach((crit) => {
      weights[crit] = draft.weights[crit] ?? 2;
    });

    onSubmit({
      topic,
      criteria,
      options: optionLines,
      mind_changer: draft.mindChanger.trim(),
      context: draft.context.trim(),
      weights,
      ...(imageData && {
        image_data: imageData.imageData,
        image_mime: imageData.imageMime,
        image_name: imageData.imageName,
      }),
    });
  };

  return (
    <section className="decision-card" id="decision-card">
      <div className="card-heading">
        <div>
          <span className="step-number">01</span>
          <h2>What are you deciding?</h2>
        </div>
      </div>

      <div className="decision-prompts">
        <span>START WITH A COMMON CHOICE</span>
        <div>
          {[
            ["A career move", "Should I switch jobs or stay in my current role?"],
            ["Where to live", "Should I move closer to work or keep my current home?"],
            ["Buy or wait", "Should I buy a new laptop now or wait six months?"],
            ["Work priority", "Should our team fix existing issues or build a new feature?"],
            ["Study path", "Should I pursue a master's degree or enter the workforce?"],
            ["Not sure yet", "Should I commit now or run a small experiment first?"],
          ].map(([label, topic]) => (
            <button key={label} type="button" onClick={() => handleTopicChange(topic)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="setup-mode">
        <span>SETUP MODE</span>
        <div>
          <button
            type="button"
            data-mode="quick"
            className={`mode-toggle ${mode === "quick" ? "selected" : ""}`}
            onClick={() => setMode("quick")}
          >
            Quick start
          </button>
          <button
            type="button"
            data-mode="full"
            className={`mode-toggle ${mode === "full" ? "selected" : ""}`}
            onClick={() => setMode("full")}
          >
            More context
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <TopicInput
          value={draft.topic}
          onChange={handleTopicChange}
          userId={user.id}
          onOpenDecision={onOpenDecision}
        />

        <OptionsInput
          value={draft.options}
          onChange={handleOptionsChange}
          topic={draft.topic}
          criteria={criteria}
        />

        {mode === "full" && (
          <div className="decision-setup mode-full" id="setup-full">
            <label className="field-label mind-label" htmlFor="mind-changer">
              What would change your mind?
            </label>
            <input
              id="mind-changer"
              maxLength={400}
              placeholder="e.g. A commute under 30 minutes, or a lower monthly payment"
              value={draft.mindChanger}
              onChange={handleMindChangerChange}
            />
            <label className="field-label mind-label" htmlFor="decision-context">
              What should the team know about your situation?
            </label>
            <textarea
              id="decision-context"
              rows={3}
              maxLength={12000}
              placeholder="Constraints, budget, timeline, responsibilities, or anything that changes what a good choice looks like."
              value={draft.context}
              onChange={handleContextChange}
            />
            <VisualAttachment onFileSelect={setImageData} />
            <DocumentAttachment
              onExtractedText={(text, filename) => {
                const header = `[Document: ${filename}]\n`;
                const next = (draft.context ? `${draft.context.trim()}\n\n` : "") + header + text;
                saveDraft({ context: next.slice(0, 12000) });
              }}
            />
            <p className="setup-note">
              Your answer helps the judge surface the assumptions that matter
              most.
            </p>
          </div>
        )}

        <div className="card-divider"></div>

        <div className="criteria-heading">
          <div>
            <span className="step-number">02</span>
            <h2>What matters most?</h2>
          </div>
          {editing === null && <button type="button" className="text-btn"
            onClick={() => setEditing(criteria.join("\n"))}>Edit criteria</button>}
        </div>

        {editing !== null && (
          <div className="decision-setup">
            <label className="field-label" htmlFor="edit-criteria">Criteria, one per line</label>
            <textarea id="edit-criteria" rows={5} value={editing} onChange={e => setEditing(e.target.value)} />
            {criteriaError && <p role="alert" className="form-error">{criteriaError}</p>}
            <div className="dialog-actions">
              <button type="button" className="cancel-button" onClick={() => {
                setEditing(null);
                setCriteriaError("");
              }}>Cancel</button>
              <button type="button" className="save-button" onClick={() => {
                const lines = editing.split("\n").map(line => line.trim()).filter(Boolean);
                if (!lines.length || lines.length > 8 || lines.some(line => line.length > 100) ||
                    new Set(lines.map(line => line.toLowerCase())).size !== lines.length) {
                  setCriteriaError("Use 1–8 distinct criteria of up to 100 characters each.");
                  return;
                }
                onCriteria(lines);
                setEditing(null);
                setCriteriaError("");
              }}>Save criteria</button>
            </div>
          </div>
        )}

        <CriteriaWeightSelector
          criteria={criteria}
          weights={draft.weights}
          onWeightChange={handleWeightChange}
        />

        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}

        <button className="start-button" type="submit">
          <span className="button-copy">Start the debate</span>
          <span className="button-arrow">→</span>
        </button>

        <div className="privacy-foot">
          Your topic and criteria go to Tavily search. Decision details and
          context go to AI providers. Images go to Gemini, not web search; image
          bytes are not saved by this app, but their filename and analysis are.
          Saved analyses and outcome notes stay with your account.
        </div>

        <QuotaDisplay />
      </form>
    </section>
  );
}
