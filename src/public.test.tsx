import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App";
import { defaultWeights, rebalance, scoreSample } from "./data/sampleBrief";

const api = vi.fn(async (url: string, _init?: RequestInit) => {
  if (url === "/api/insights") return Response.json({ decisions: 0, outcomes: { recorded: 0, rated: 0 } });
  const user = url === "/api/auth/me" ? null : { id: 1, email: "visitor@example.org" };
  return new Response(JSON.stringify(url === "/api/quota" ? { quotas: {} } : { user }));
});

beforeEach(() => {
  vi.stubGlobal("fetch", api);
  vi.stubGlobal("scrollTo", vi.fn());
  history.replaceState(null, "", "/");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("keeps weights at 100%, including at both extremes, and rounds the totals once", () => {
  expect(scoreSample(defaultWeights).totals).toEqual(["4.06", "3.49", "3.63"]);
  expect(scoreSample([20, 32, 31, 17]).leaders).toEqual(["Workforce", "Specialised MSc"]);
  let weights = defaultWeights;
  for (let i = 0; i < 4; i++) {
    for (let value = 100; value >= 0; value--) {
      weights = rebalance(weights, i, value);
      expect(weights[i]).toBe(value);
      expect(weights.every(n => n >= 0 && Number.isInteger(n))).toBe(true);
      expect(weights.reduce((sum, n) => sum + n, 0)).toBe(100);
    }
  }
  expect(scoreSample([0, 90, 0, 10]).totals[0]).toBe("4.13");
});

it("updates the leader, keeps changes across tabs and resets the what-if", async () => {
  render(<App />);
  const sliders = await screen.findAllByRole("slider");
  expect(screen.getByRole("status")).toHaveTextContent("Workforce leads");
  fireEvent.change(sliders[2], { target: { value: "60" } });
  expect(screen.getByRole("status")).toHaveTextContent("Specialised MSc leads");
  fireEvent.click(screen.getByRole("tab", { name: "Opposing arguments" }));
  fireEvent.click(screen.getByRole("tab", { name: "Comparative scorecard" }));
  expect(sliders[2]).toHaveValue("60");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.change(sliders[3], { target: { value: "60" } });
  expect(screen.getByRole("status")).toHaveTextContent("12-mo Deferral leads");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  expect(screen.getByRole("checkbox")).not.toBeChecked();
  expect(sliders.map(s => Number((s as HTMLInputElement).value))).toEqual(defaultWeights);
  expect(screen.getByText("3.63 / 5.00")).toBeVisible();
});

it("opens the full sample at the top, supports history and has consistent totals", async () => {
  render(<App />);
  const link = await screen.findByText(/Read the full sample brief/);
  vi.mocked(window.scrollTo).mockClear();
  fireEvent.click(link);
  expect(location.pathname).toBe("/sample");
  expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  expect(screen.getAllByText("3.63 / 5.00")).toHaveLength(2);
  expect(screen.queryByText(/68%/)).toBeNull();
  history.back();
  await screen.findByRole("slider", { name: /Applied systems/ });
  history.forward();
  await screen.findByText(/2 open questions/);
  fireEvent.click(screen.getByRole("link", { name: "Privacy Policy" }));
  expect(location.pathname).toBe("/privacy");
  expect(screen.getByRole("heading", { name: "Privacy Policy" })).toBeVisible();
});

it("validates signup inline, offers independent toggles and signs in without reloading", async () => {
  const visitor = userEvent.setup();
  render(<App />);
  await visitor.click((await screen.findAllByRole("button", { name: /Start a decision/ }))[0]);
  expect(location.pathname).toBe("/create-account");
  expect(screen.getByText(/12–128 characters/)).toBeVisible();
  const submit = screen.getByRole("button", { name: "Create account" });
  await visitor.click(submit);
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email");
  const confirmation = screen.getByLabelText("Confirm password");
  expect(confirmation).toBeRequired();
  await visitor.click(screen.getByRole("button", { name: "Show confirmation password" }));
  expect(confirmation).toHaveAttribute("type", "text");
  expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  await visitor.type(screen.getByLabelText("Email address"), "visitor@example.org");
  await visitor.type(screen.getByLabelText("Password"), "long-test-password");
  await visitor.click(submit);
  expect(screen.getByRole("alert")).toHaveTextContent("Passwords do not match");
  await visitor.type(confirmation, "long-test-password");
  await visitor.click(submit);
  await screen.findByText("New decision", { selector: "b" });
  expect(location.pathname).toBe("/");
});

it("signs in to the workspace using the app's session state", async () => {
  history.replaceState(null, "", "/sign-in");
  const visitor = userEvent.setup();
  render(<App />);
  await visitor.type(await screen.findByLabelText("Email address"), "visitor@example.org");
  await visitor.type(screen.getByLabelText("Password"), "example-password");
  await visitor.click(screen.getByRole("button", { name: "Sign in" }));
  await screen.findByText("Recent decisions");
  expect(location.pathname).toBe("/");
  expect(api.mock.calls.filter(([url]) => url === "/api/auth/me")).toHaveLength(1);
});

it("keeps submitted criteria and topic in streamed briefs and opens a clean next decision", async () => {
  history.replaceState(null, "", "/create-account");
  const visitor = userEvent.setup();
  render(<App />);
  fireEvent.change(await screen.findByLabelText("Email address"), { target: { value: "visitor@example.org" } });
  for (const label of ["Password", "Confirm password"]) {
    fireEvent.change(screen.getByLabelText(label), { target: { value: "example-password" } });
  }
  await visitor.click(screen.getByRole("button", { name: "Create account" }));
  await visitor.click(await screen.findByText("Study path"));
  await visitor.click(screen.getByText("Edit criteria"));
  fireEvent.change(screen.getByLabelText("Criteria, one per line"), { target: { value: "Time\nCost" } });
  await visitor.click(screen.getByText("Save criteria"));
  const data = { id: 3, created_at: 1700000000, options: ["Study", "Work"], verdict: "Study",
    scorecard: [{ option: "Study", criterion: "Time", score: 4, reasoning: "Flexible", sources: [] }] };
  api.mockResolvedValueOnce(new Response(JSON.stringify({ type: "result", data }) + "\n",
    { headers: { "Content-Type": "application/x-ndjson" } }));
  await visitor.click(screen.getByText("Start the debate"));
  expect(await screen.findByRole("heading", { name: /Should I pursue a master's/ })).toBeVisible();
  await visitor.click(screen.getByText("Weighted scorecard"));
  expect(screen.getByRole("columnheader", { name: "Time" })).toBeVisible();
  await visitor.click(screen.getByText("Executive brief"));
  await visitor.click(screen.getByText("Start new decision"));
  expect(await screen.findByLabelText(/Describe the decision/)).toHaveValue("");
  localStorage.clear();
});

it("shows a single-use replacement code after offline recovery and clears it on continue", async () => {
  history.replaceState(null, "", "/forgot-password");
  const visitor = userEvent.setup();
  const replacement = "b".repeat(43);
  api.mockResolvedValueOnce(Response.json({ user: null, email_recovery: false }))
    .mockResolvedValueOnce(Response.json({ ok: true, recovery_code: replacement }));
  render(<App />);
  fireEvent.change(await screen.findByLabelText("Recovery code"), { target: { value: "a".repeat(43) } });
  for (const label of ["New password", "Confirm password"]) {
    fireEvent.change(screen.getByLabelText(label), { target: { value: "updated-password" } });
  }
  await visitor.click(screen.getByText("Reset password"));
  expect(await screen.findByText(replacement)).toBeVisible();
  await visitor.click(screen.getByText("Continue"));
  expect(screen.queryByText(replacement)).toBeNull();
  expect(screen.getByRole("status")).toHaveTextContent("Password updated");
});

it("requests a reset and handles a direct email link without sending the token to the sign-in page", async () => {
  history.replaceState(null, "", "/sign-in");
  const visitor = userEvent.setup();
  const app = render(<App />);
  await visitor.click(await screen.findByText("Forgot password?"));
  expect(location.pathname).toBe("/forgot-password");
  await visitor.type(screen.getByLabelText("Email address"), "visitor@example.org");
  await visitor.click(screen.getByText("Send reset link"));
  await screen.findByText(/If an account matches/);
  expect(api).toHaveBeenCalledWith("/api/auth/forgot-password", expect.objectContaining({
    body: JSON.stringify({ email: "visitor@example.org" }),
  }));
  app.unmount();
  const token = "a".repeat(43);
  history.replaceState(null, "", "/reset-password#token=" + token);
  render(<App />);
  const password = "long-new-password";
  await visitor.type(await screen.findByLabelText("New password"), password);
  await visitor.type(screen.getByLabelText("Confirm password"), password);
  await visitor.click(screen.getByText("Reset password"));
  await waitFor(() => expect(location.pathname).toBe("/sign-in"));
  expect(location.hash).toBe("");
  expect(screen.getByRole("status")).toHaveTextContent("Password updated");
  expect(api).toHaveBeenCalledWith("/api/auth/reset-password", expect.objectContaining({
    body: JSON.stringify({ token, password }),
  }));
});
