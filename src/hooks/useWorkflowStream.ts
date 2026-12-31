import { useState, useRef, useCallback } from "react";
import type { Decision, WorkflowEvent, StageEvent } from "../types";
import { apiFetch, formatApiError } from "../lib/api";

interface StreamState {
  stages: StageEvent[];
  result: Decision | null;
  error: string | null;
  isStreaming: boolean;
}

export function useWorkflowStream() {
  const [state, setState] = useState<StreamState>({
    stages: [],
    result: null,
    error: null,
    isStreaming: false,
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  const startStream = useCallback(async (url: string, body: unknown) => {
    // Cancel any existing stream
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setState({
      stages: [],
      result: null,
      error: null,
      isStreaming: true,
    });

    try {
      const response = await apiFetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          formatApiError(data.detail, "The analysis could not be completed.")
        );
      }

      // Check if streaming or regular JSON
      const contentType = response.headers.get("content-type");
      if (!contentType?.includes("application/x-ndjson")) {
        // Legacy JSON response
        const result = (await response.json()) as Decision;
        setState({
          stages: [],
          result,
          error: null,
          isStreaming: false,
        });
        return result;
      }

      // Handle NDJSON streaming
      if (!response.body) {
        throw new Error("The workflow stream is unavailable.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let result: Decision | null = null;

      const processLine = (line: string) => {
        if (!line.trim()) return;

        const event = JSON.parse(line) as WorkflowEvent;

        if (event.type === "stage") {
          setState((prev) => {
            const existingIndex = prev.stages.findIndex(
              (s) => s.stage === event.stage
            );
            const updatedStages =
              existingIndex >= 0
                ? prev.stages.map((s, i) =>
                    i === existingIndex ? event : s
                  )
                : [...prev.stages, event];
            return { ...prev, stages: updatedStages };
          });
        } else if (event.type === "error") {
          throw new Error(
            formatApiError(event.detail, "The analysis failed.")
          );
        } else if (event.type === "result") {
          result = event.data;
        }
      };

      try {
        while (true) {
          const { done, value } = await reader.read();
          buffer += decoder.decode(value, { stream: !done });

          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          lines.forEach(processLine);

          if (done) break;
        }

        // Process any remaining buffer
        if (buffer.trim()) {
          processLine(buffer);
        }

        if (!result) {
          throw new Error(
            "The workflow ended before a result was received."
          );
        }

        setState({
          stages: [],
          result,
          error: null,
          isStreaming: false,
        });

        return result;
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setState({
          stages: [],
          result: null,
          error: "Analysis cancelled.",
          isStreaming: false,
        });
        return null;
      }

      const errorMessage =
        err instanceof Error
          ? err.message
          : "The analysis could not be completed.";

      setState({
        stages: [],
        result: null,
        error: errorMessage,
        isStreaming: false,
      });

      throw err;
    } finally {
      abortControllerRef.current = null;
    }
  }, []);

  const cancelStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  return {
    ...state,
    startStream,
    cancelStream,
  };
}
