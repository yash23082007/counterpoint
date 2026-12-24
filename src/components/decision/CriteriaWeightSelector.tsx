import type { ChangeEvent } from "react";

interface CriteriaWeightSelectorProps {
  criteria: string[];
  weights: Record<string, number>;
  onWeightChange: (criterion: string, weight: number) => void;
}

export function CriteriaWeightSelector({
  criteria,
  weights,
  onWeightChange,
}: CriteriaWeightSelectorProps) {
  const handleChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const criterion = e.target.dataset.weightFor;
    if (criterion) {
      onWeightChange(criterion, Number(e.target.value));
    }
  };

  const getDotClass = (index: number) => {
    return `dot dot-${index % 4}`;
  };

  if (criteria.length === 0) {
    return (
      <span className="criteria-hint">
        No criteria selected. Add some in the sidebar.
      </span>
    );
  }

  return (
    <div className="selected-criteria">
      {criteria.map((criterion, index) => {
        const weight = weights[criterion] ?? 2;
        return (
          <label key={criterion} className="selected-chip">
            <i className={getDotClass(index)}></i>
            <span>{criterion}</span>
            <select
              className="criterion-weight"
              data-weight-for={criterion}
              aria-label={`Priority for ${criterion}`}
              value={weight}
              onChange={handleChange}
            >
              <option value="1">Lower</option>
              <option value="2">Normal</option>
              <option value="3">Highest</option>
            </select>
          </label>
        );
      })}
    </div>
  );
}
