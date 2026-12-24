export interface User {
  id: number;
  email: string;
}

export interface Source {
  title: string;
  url: string;
  content: string;
  published_date?: string | null;
}

export interface ScorecardRow {
  option: string;
  criterion: string;
  score: number | null;
  reasoning: string;
  sources: number[];
}

export interface WeightedTotal {
  option: string;
  weighted_score: number | null;
  scored_criteria: number;
  total_criteria: number;
}

export interface Scenario {
  weights: Record<string, number>;
  assumption?: string;
  verdict: string;
  weighted_totals: WeightedTotal[];
  created_at: number;
}

export interface Outcome {
  choice: string;
  notes?: string;
  usefulness?: "yes" | "partly" | "no";
  source_trust?: number | null;
  updated_at?: number;
}

export interface Decision {
  id: number;
  created_at: number;
  topic: string;
  criteria: string[];
  options: string[];
  comparison_options?: string[];
  mind_changer?: string;
  context?: string;
  weights?: Record<string, number>;
  analysis?: {
    workflow?: {
      research_focus?: string;
      followup_criterion?: string;
      provider?: string;
      model?: string;
      latency_ms?: number;
      tokens?: number;
    };
  };
  red_team?: string;
  outcome?: Outcome;
  revisit_at?: number | null;
  image_analysis?: string;
  image_name?: string;
  framing?: string;
  research_review?: string;
  confidence?: "Low" | "Medium" | "High";
  scorecard?: ScorecardRow[];
  change_triggers?: string[];
  scenarios?: Scenario[];
  weighted_totals?: WeightedTotal[];
  for: string;
  against: string;
  verdict: string;
  sources?: Source[];
}

export interface QuotaInfo {
  remaining: number;
  limit: number;
  reset_at: number;
}

export interface Quota {
  analyses: QuotaInfo;
  framing: QuotaInfo;
  scenarios: QuotaInfo;
  learning_reviews: QuotaInfo;
}

export interface StageEvent {
  type: "stage";
  stage: string;
  status: "running" | "complete" | "failed";
}

export interface ResultEvent {
  type: "result";
  data: Decision;
}

export interface ErrorEvent {
  type: "error";
  detail: string;
}

export type WorkflowEvent = StageEvent | ResultEvent | ErrorEvent;

export const STAGE_LABELS: Record<string, string> = {
  frame: "Decision framing",
  image: "Visual analysis",
  search: "Web research",
  research: "Evidence review",
  "research-followup": "Additional research",
  "advocate-for": "Supporting case",
  "advocate-against": "Opposing case",
  "red-team": "Critical review",
  scorecard: "Criteria evaluation",
  judge: "Final synthesis",
};
