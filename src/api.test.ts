import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "./api";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("apiRequest", () => {
  it("adds a JSON content type only when the request has a body", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() =>
        Promise.resolve(new Response(JSON.stringify({ ok: true }))),
      );

    await apiRequest("/api/decisions");
    await apiRequest("/api/decisions", {
      method: "POST",
      body: JSON.stringify({ topic: "A decision" }),
    });

    expect(
      new Headers(fetchMock.mock.calls[0][1]?.headers).has("Content-Type"),
    ).toBe(false);
    expect(
      new Headers(fetchMock.mock.calls[1][1]?.headers).get("Content-Type"),
    ).toBe("application/json");
  });

  it("reports invalid response JSON instead of treating it as success", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{"));

    await expect(apiRequest("/api/version")).rejects.toThrow(
      "The server returned an invalid response.",
    );
  });
});
