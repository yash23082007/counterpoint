import { render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { apiFetch, apiRequest } from "./api";
import { FormattedText } from "./formatText";

afterEach(() => vi.unstubAllGlobals());

it("renders external markup as text while preserving Markdown and valid citations", () => {
  const text = [
    "# Recommendation", "**Check [1]** and *compare* [0] [2] <br> `code`",
    "1. First", "2. Second", "", "Evidence", "| <Option> | Score |",
    "| --- | --- |", "| <img src=x onerror=alert(1)> | 4 |", "<script>bad()</script>",
  ].join("\n");
  const { container } = render(<FormattedText text={text} sourceCount={1} />);
  expect(container.querySelector("img,script,[onerror]")).toBeNull();
  expect(container.querySelector("td")?.textContent).toContain("<img");
  expect(container.querySelector("td")?.getAttribute("data-label")).toBe("<Option>");
  expect(container.querySelectorAll("a")).toHaveLength(1);
  expect(container.querySelector("strong a")?.getAttribute("href")).toBe("#source-1");
  expect(container.querySelectorAll("ol li")).toHaveLength(2);
  expect(container.querySelector("h4.section-label")?.textContent).toBe("Evidence");
  expect(container.querySelector("code")?.textContent).toBe("code");
});

it("sends session tokens only on local writes, including multipart and NDJSON", async () => {
  const requests: Headers[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    requests.push(new Headers(init.headers));
    const headers = new Headers();
    if (url === "/api/auth/login") headers.set("X-CSRF-Token", "first");
    if (url === "/api/auth/me") headers.set("X-CSRF-Token", "second");
    return new Response("{}", { headers });
  });
  await apiRequest("/api/auth/login", { method: "POST" });
  await apiRequest("/api/decisions/1/outcome", { method: "PATCH", body: "{}" });
  await apiRequest("/api/auth/me");
  await apiFetch("/api/debate?stream=true", { method: "POST" });
  await apiFetch("/api/documents/parse", { method: "POST", body: new FormData() });
  await expect(apiFetch("https://example.org/api/test", { method: "POST" })).rejects.toThrow();
  await apiRequest("/api/auth/logout", { method: "POST" });
  await apiRequest("/api/auth/login", { method: "POST" });
  expect(requests.map(h => h.get("X-CSRF-Token"))).toEqual([
    null, "first", null, "second", "second", "second", null,
  ]);
  expect(requests[4].has("Content-Type")).toBe(false);
});
