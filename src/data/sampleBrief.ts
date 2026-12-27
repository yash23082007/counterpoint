export type SampleScoreRow = {
  criterion: string;
  weight: string;
  scores: [number, number, number];
};

export const sampleTopic =
  "Should I pursue a specialised master's degree or enter the workforce?";

export const sampleContext =
  "Final-year computer science undergraduate weighing a 2-year specialised ML systems MSc against a direct Junior Systems Engineer offer.";

export const sampleRecommendation = {
  confidence: "68%",
  confidenceLabel: "Moderate",
  headline: "Enter the workforce now; reassess specialised study after 18 months",
  rationale:
    "When financial runway (35%) and optionality (15%) carry half of your decision weight, direct industry entry outperforms immediate tuition commitment (4.06 vs 3.49).",
  triggers: [
    "Full tuition fellowship or employer-sponsored tuition grant.",
    "Target career shifts exclusively to frontier research labs requiring an MSc/PhD track.",
  ],
  uncertainty:
    "Graduate hiring markets can shift over a 24-month horizon.",
};

export const sampleOptions = [
  {
    letter: "A",
    name: "Enter the workforce now",
    score: "4.06",
    detail: "Accept Junior Systems Engineer offer, build production experience, and save capital.",
  },
  {
    letter: "B",
    name: "Specialised 2-year MSc",
    score: "3.49",
    detail: "Enrol full-time in a Systems & ML master's programme with thesis track.",
  },
  {
    letter: "C",
    name: "Defer admission 12 months",
    score: "3.62",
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

export const sampleScorecard: {
  criteria: string[];
  weights: string[];
  rows: SampleScoreRow[];
  totals: [string, string, string];
} = {
  criteria: ["Workforce", "Specialised MSc", "12-mo Deferral"],
  weights: ["35%", "30%", "20%", "15%"],
  rows: [
    { criterion: "2-year net financial position", weight: "35%", scores: [4.6, 2.1, 3.8] },
    { criterion: "Applied systems mastery", weight: "30%", scores: [4.1, 4.3, 3.9] },
    { criterion: "Research credential signaling", weight: "20%", scores: [2.8, 4.7, 3.1] },
    { criterion: "Optionality after 18 months", weight: "15%", scores: [4.4, 3.5, 3.4] },
  ],
  totals: ["4.06", "3.49", "3.62"],
};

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
