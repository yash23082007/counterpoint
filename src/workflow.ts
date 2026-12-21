import { formatApiError } from "./api";

export type StageEvent = { type: "stage"; stage: string; status: "running" | "complete" | "failed" };

export const stageLabels: Record<string, string> = {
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

export async function readWorkflowResponse(
  response: Response,
  onStage: (event: StageEvent) => void,
): Promise<Record<string, any>> {
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(formatApiError(data.detail, "The analysis could not be completed."));
  }
  if (!response.headers.get("content-type")?.includes("application/x-ndjson")) {
    return await response.json();
  }
  if (!response.body) throw new Error("The workflow stream is unavailable.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result: Record<string, any> | undefined;
  const handle = (line: string) => {
    if (!line.trim()) return;
    const event = JSON.parse(line);
    if (event.type === "stage" && event.stage in stageLabels) onStage(event);
    if (event.type === "error") throw new Error(formatApiError(event.detail, "The analysis failed."));
    if (event.type === "result") result = event.data;
  };
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      lines.forEach(handle);
      if (done) break;
    }
    if (buffer.trim()) handle(buffer);
    if (!result) throw new Error("The workflow ended before a result was received.");
    return result;
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
