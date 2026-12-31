import { useRef, useState } from "react";
import {
  defaultWeights, rebalance, sampleRecommendation, sampleScorecard, scoreSample,
} from "../../data/sampleBrief";

export function SampleScorecard() {
  const [weights, setWeights] = useState(defaultWeights);
  const [guaranteedReturn, setGuaranteedReturn] = useState(false);
  const { rows, options } = sampleScorecard;
  const { scores, totals, leaders } = scoreSample(weights, guaranteedReturn);
  const original = !guaranteedReturn && weights.every((w, i) => w === defaultWeights[i]);
  // Use the same proportions throughout a drag so repeated rounding cannot skew the result.
  const baseline = useRef({ index: -1, weights });

  function adjust(index: number, value: number) {
    if (baseline.current.index !== index) baseline.current = { index, weights };
    setWeights(rebalance(baseline.current.weights, index, value));
  }

  function reset() {
    baseline.current = { index: -1, weights: defaultWeights };
    setWeights(defaultWeights);
    setGuaranteedReturn(false);
  }

  return (
    <div className="pub-tab-panel pub-live" role="tabpanel" aria-label="Comparative scorecard">
      <section className="pub-weights" aria-label="Adjust weights">
        <div className="pub-weights-head">
          <h3>What matters most?</h3>
          <button type="button" className="pub-link" onClick={reset}>Reset</button>
        </div>
        <p>Move a slider. The other weights adjust to keep the total at 100%.</p>
        {rows.map(({ criterion }, i) => (
          <label key={criterion}>
            <span>{criterion}</span>
            <span aria-hidden="true" className="pub-num">{weights[i]}%</span>
            <input type="range" min={0} max={100} step={1}
              value={weights[i]} aria-label={criterion} aria-valuetext={`${weights[i]}%`}
              onChange={event => adjust(i, event.target.valueAsNumber)} />
          </label>
        ))}
        <label className="pub-what-if">
          <input type="checkbox" checked={guaranteedReturn}
            onChange={event => setGuaranteedReturn(event.target.checked)} />
          <span>What if your employer guarantees a job after deferred study?</span>
        </label>
        <p>{guaranteedReturn
          ? "Deferral’s optionality rises from 3.4 to 4.9. Try weighting it at 60%."
          : "Try raising research credential signalling to 60% to see the MSc take the lead."}</p>
      </section>
      <div className="pub-live-results">
        <div className="pub-score-table-wrap">
          <table className="pub-score-table" aria-label="Fit scores out of five">
            <thead>
              <tr>
                <th>Criterion</th>
                <th>Weight</th>
                {options.map(option => <th key={option}>{option}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ criterion }, i) => (
                <tr key={criterion}>
                  <td>{criterion}</td>
                  <td className="pub-num">{weights[i]}%</td>
                  {scores[i].map((score, j) => (
                    <td className="pub-num" key={options[j]}>{score.toFixed(1)}</td>
                  ))}
                </tr>
              ))}
              <tr className="pub-score-total">
                <td>Weighted total</td>
                <td className="pub-num">100%</td>
                {totals.map((total, i) => (
                  <td key={options[i]} className="pub-num" data-leader={leaders.includes(options[i])}>
                    {total} / 5.00
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <aside className="pub-verdict-card" role="status" aria-atomic="true">
          <span className="pub-verdict-tag">
            {original ? `Model judgement · ${sampleRecommendation.confidenceLabel} confidence`
              : guaranteedReturn ? "What-if · Guaranteed job" : "Live comparison · Your weights"}
          </span>
          <h3>
            {leaders.length === 1 ? `${leaders[0]} leads` : `${leaders.join(" and ")} tie`}
            {" · "}{totals[options.indexOf(leaders[0])]} / 5.00
          </h3>
          <p>{original ? sampleRecommendation.rationale :
            options.map((option, i) => `${option} ${totals[i]}`).join(" · ")}</p>
        </aside>
      </div>
    </div>
  );
}
