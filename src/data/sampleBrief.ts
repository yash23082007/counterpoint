export type SampleScoreRow = {
  criterion: string;
  weight: number;
  scores: [number, number, number];
};

export const sampleTopic =
  "Should I pursue a specialised master's degree or enter the workforce?";

export const sampleContext =
  "Final-year computer science undergraduate weighing a 2-year specialised ML systems MSc against a direct Junior Systems Engineer offer.";

export const sampleRecommendation = {
  confidenceLabel: "Moderate",
  headline: "Enter the workforce now and reassess specialised study after 18 months",
  rationale:
    "Financial position and flexibility carry half the weight. Starting work earns a salary now and leaves the option of postgraduate study open.",
  triggers: [
    "Full tuition fellowship or employer-sponsored tuition grant.",
    "Target career shifts exclusively to frontier research labs requiring an MSc/PhD track.",
  ],
  uncertainty:
    "Will funding cover tuition? Will the roles you want require a postgraduate degree?",
};

export const sampleOptions = [
  {
    letter: "A",
    name: "Enter the workforce now",
    detail: "Accept Junior Systems Engineer offer, build production experience, and save capital.",
  },
  {
    letter: "B",
    name: "Specialised 2-year MSc",
    detail: "Enrol full-time in a Systems & ML master's programme with thesis track.",
  },
  {
    letter: "C",
    name: "Defer admission 12 months",
    detail: "Work one year while holding a deferred seat, then decide with real industry data.",
  },
];

export const sampleArguments = {
  for: {
    title: "For workforce entry",
    body: "Compounding salary and production mentorship reduce opportunity cost and clarify whether an MSc is even needed.",
  },
  against: {
    title: "Against workforce entry",
    body: "Lifestyle inertia makes returning to full-time study harder after two years of full-time income.",
  },
};

export const sampleRisks = [
  {
    title: "Tuition payback risk",
    body: "Unfunded 2-year degrees require 4–6 years of post-graduation salary delta to break even.",
  },
  {
    title: "Credential gate risk",
    body: "Research-scientist roles frequently filter for graduate degrees regardless of engineering tenure.",
  },
];

const options = ["Workforce", "Specialised MSc", "12-mo Deferral"];
const rows: SampleScoreRow[] = [
  { criterion: "2-year net financial position", weight: 35, scores: [4.6, 2.1, 3.8] },
  { criterion: "Applied systems mastery", weight: 30, scores: [4.1, 4.3, 3.9] },
  { criterion: "Research credential signalling", weight: 20, scores: [2.8, 4.7, 3.1] },
  { criterion: "Optionality after 18 months", weight: 15, scores: [4.4, 3.5, 3.4] },
];

export const defaultWeights = rows.map(row => row.weight);

export function scoreSample(weights: number[], guaranteedReturn = false) {
  const scores = rows.map((row, index) =>
    guaranteedReturn && index === 3 ? [row.scores[0], row.scores[1], 4.9] : row.scores
  );
  // Integer tenths × whole percentages gives thousandths. Round once for display and ties.
  const totals = options.map((_, column) => {
    const sum = scores.reduce((total, row, i) => total + Math.round(row[column] * 10) * weights[i], 0);
    return (Math.round(sum / 10) / 100).toFixed(2);
  });
  const highest = Math.max(...totals.map(Number));
  const leaders = options.filter((_, index) => Number(totals[index]) === highest);
  return { scores, totals, leaders };
}

export const sampleScorecard = { options, rows, totals: scoreSample(defaultWeights).totals };

// Distribute leftover percentage points by largest remainder to keep the total exactly 100.
export function rebalance(weights: number[], changed: number, value: number) {
  const basis = weights[changed] === 100 ? defaultWeights : weights;
  const remaining = 100 - basis[changed];
  const shares = basis.map((weight, i) => i === changed ? value : weight * (100 - value) / remaining);
  const result = shares.map(Math.floor);
  const order = shares.map((share, i) => ({ i, fraction: share - result[i] }))
    .filter(item => item.i !== changed)
    .sort((a, b) => b.fraction - a.fraction);
  const missing = 100 - result.reduce((sum, n) => sum + n, 0);
  for (const { i } of order.slice(0, missing)) result[i]++;
  return result;
}

export const sampleDebate = {
  forWorkforce:
    "Immediate production experience, zero tuition debt, and clearer signal on which specialisation actually compounds in practice.",
  againstWorkforce:
    "Returning to full-time study grows harder once living expenses rise; research-lab roles often screen strictly on graduate credentials.",
};

export const sampleTriggers =
  "Switch to the Specialised MSc if you receive a full tuition fellowship or if your target role is frontier research rather than applied engineering.";

export const workflowStages = [
  { n: "01", name: "Framing", detail: "Clarify options & constraints" },
  { n: "02", name: "Research", detail: "Live web sources & provenance" },
  { n: "03", name: "Advocacy", detail: "Strongest case for each option" },
  { n: "04", name: "Opposition", detail: "Counter-evidence & friction" },
  { n: "05", name: "Red-team", detail: "Blind spots & failure modes" },
  { n: "06", name: "Evaluation", detail: "0–5 fit against your weights" },
  { n: "07", name: "Judgement", detail: "Verdict, confidence & triggers" },
];
