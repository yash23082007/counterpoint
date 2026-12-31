export function formatApiError(detail: unknown, fallback: string): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (!item || typeof item !== "object") return "";
        const message = (item as { msg?: unknown }).msg;
        return typeof message === "string" ? message : "";
      })
      .filter(Boolean);
    if (messages.length) return messages.join(" ");
  }
  if (detail && typeof detail === "object") {
    const message = (detail as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return fallback;
}

const csrfHeader = "X-CSRF-Token";
let csrfToken: string | null = null;

// Keep the token in this tab only, including for uploads and streamed analyses.
export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const target = new URL(url, window.location.href);
  if (target.origin !== window.location.origin || !target.pathname.startsWith("/api/")) {
    throw new Error("Expected a local API path.");
  }
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (csrfToken && !["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers.set(csrfHeader, csrfToken);
  }
  const response = await fetch(url, { ...init, headers, redirect: "error" });
  if (response.ok && !init.signal?.aborted) {
    const path = target.pathname;
    if (["/api/auth/me", "/api/auth/login", "/api/auth/signup"].includes(path)) {
      csrfToken = response.headers.get(csrfHeader);
    } else if (path === "/api/auth/logout" || (path === "/api/me" && method === "DELETE")) {
      csrfToken = null;
    }
  }
  return response;
}

export async function apiRequest<T>(
  url: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await apiFetch(url, {
    ...init,
    headers,
  });
  let data: { detail?: unknown };
  try {
    data = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }
  if (!response.ok)
    throw new Error(
      formatApiError(data.detail, "The request could not be completed."),
    );
  return data as T;
}
