import type { StageEvent } from "../../types";
import { STAGE_LABELS } from "../../types";
import clsx from "clsx";

interface StageListProps {
  stages: StageEvent[];
}

export function StageList({ stages }: StageListProps) {
  if (stages.length === 0) return null;

  return (
    <ol className="live-stages" id="live-stages">
      {stages.map((stage) => {
        const label = STAGE_LABELS[stage.stage] || stage.stage;
        
        return (
          <li
            key={stage.stage}
            className={clsx({
              "stage-running": stage.status === "running",
              "stage-complete": stage.status === "complete",
              "stage-failed": stage.status === "failed",
            })}
          >
            <span className="stage-dot"></span>
            {label}
            {stage.status === "running" && <small>in progress</small>}
            {stage.status === "complete" && <small>✓</small>}
            {stage.status === "failed" && <small>✗</small>}
          </li>
        );
      })}
    </ol>
  );
}
