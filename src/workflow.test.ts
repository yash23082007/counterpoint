import { describe, expect, it } from "vitest";
import { readWorkflowResponse } from "./workflow";

describe("workflow response", () => {
  it("reads events across chunk boundaries", async () => {
    const chunks = [
      '{"type":"stage","stage":"frame","status":"running"}\n{"type":"res',
      'ult","data":{"id":4}}\n',
    ];
    const stream = new ReadableStream({
      start(controller) {
        chunks.forEach((chunk) => controller.enqueue(new TextEncoder().encode(chunk)));
        controller.close();
      },
    });
    const events: string[] = [];
    const result = await readWorkflowResponse(
      new Response(stream, { headers: { "content-type": "application/x-ndjson" } }),
      (event) => events.push(event.stage),
    );
    expect(events).toEqual(["frame"]);
    expect(result.id).toBe(4);
  });

  it("reports stream errors and incomplete results", async () => {
    const response = (body: string) => new Response(body, {
      headers: { "content-type": "application/x-ndjson" },
    });
    await expect(readWorkflowResponse(response('{"type":"error","detail":"Unavailable"}\n'), () => {}))
      .rejects.toThrow("Unavailable");
    await expect(readWorkflowResponse(response(""), () => {})).rejects.toThrow("before a result");
  });

  it("supports the existing JSON response", async () => {
    expect(await readWorkflowResponse(Response.json({ id: 5 }), () => {})).toEqual({ id: 5 });
  });
});
