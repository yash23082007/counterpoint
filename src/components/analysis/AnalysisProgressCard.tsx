import type { StageEvent } from "../../types";
import { StageList } from "./StageList";

interface AnalysisProgressCardProps {
  stages: StageEvent[];
  onCancel: () => void;
}

export function AnalysisProgressCard({
  stages,
  onCancel,
}: AnalysisProgressCardProps) {
  const currentStage = stages.find((s) => s.status === "running");

  return (
    <section className="loading-card" id="loading-card">
      <div className="loading-orbit">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <div className="eyebrow">
        <span className="pulse"></span> LIVE WORKFLOW
      </div>
      <h2>Testing the decision from every side.</h2>
      <p id="loading-step" role="status">
        {currentStage
          ? `Working on ${currentStage.stage}...`
          : stages.length === 0
          ? "Connecting to the analysis service…"
          : "Processing your decision..."}
      </p>
      <StageList stages={stages} />
      <button
        type="button"
        className="secondary-button loading-cancel"
        id="cancel-analysis"
        onClick={onCancel}
      >
        Cancel analysis
      </button>
    </section>
  );
}
