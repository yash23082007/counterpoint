"""Bounded multi-agent tool-calling loop for evidence and assumption audits."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

MAX_ITERATIONS_CAP = 5
DEFAULT_MAX_ITERATIONS = 4

ToolFn = Callable[[dict[str, Any]], dict[str, Any]]


@dataclass(frozen=True)
class AgentTool:
    name: str
    description: str
    fn: ToolFn


def _tool_check_source_coverage(decision: dict[str, Any]) -> dict[str, Any]:
    sources = decision.get("sources") or []
    verified_count = sum(
        1 for s in sources if isinstance(s, dict) and str(s.get("url", "")).startswith("http")
    )
    missing_date = sum(1 for s in sources if isinstance(s, dict) and not s.get("published_date"))
    gaps: list[str] = []
    if verified_count == 0:
        gaps.append("No verified external web sources are attached to this brief.")
    elif verified_count < 3:
        gaps.append(f"Only {verified_count} web source(s) attached; consider adding independent evidence.")
    if missing_date and verified_count:
        gaps.append(f"{missing_date} source(s) lack a publication date for recency verification.")
    return {
        "summary": f"Checked {len(sources)} source(s); {verified_count} have valid HTTP URLs.",
        "gaps": gaps,
        "metrics": {"source_count": len(sources), "verified_urls": verified_count},
    }


def _tool_audit_scorecard(decision: dict[str, Any]) -> dict[str, Any]:
    scorecard = decision.get("scorecard") or []
    criteria = decision.get("criteria") or []
    options = decision.get("comparison_options") or decision.get("options") or []
    expected = len(criteria) * len(options)
    scored = sum(
        1
        for row in scorecard
        if isinstance(row, dict)
        and isinstance(row.get("score"), (int, float))
        and not isinstance(row.get("score"), bool)
    )
    gaps: list[str] = []
    if expected and scored < expected:
        gaps.append(f"Scorecard is incomplete ({scored}/{expected} option-criterion pairs scored).")
    elif not scorecard:
        gaps.append("No structured scorecard rows were generated for this decision.")
    return {
        "summary": f"Audited scorecard coverage: {scored}/{expected or len(scorecard)} cells scored.",
        "gaps": gaps,
        "metrics": {"scored": scored, "expected": expected},
    }


def _tool_detect_assumptions(decision: dict[str, Any]) -> dict[str, Any]:
    mind_changer = str(decision.get("mind_changer") or "").strip()
    red_team = str(decision.get("red_team") or "").strip()
    triggers = decision.get("change_triggers") or []
    gaps: list[str] = []
    recommendations: list[str] = []
    if not mind_changer:
        gaps.append("No falsification condition ('what would change your mind') was supplied.")
        recommendations.append("Add a concrete threshold or event that would reverse your choice.")
    if not red_team:
        gaps.append("Red-team critique is missing.")
    if not triggers:
        recommendations.append("Define 1–3 measurable change triggers before revisiting this decision.")
    return {
        "summary": f"Reviewed assumptions: mind_changer={'yes' if mind_changer else 'no'}, triggers={len(triggers)}.",
        "gaps": gaps,
        "recommendations": recommendations,
    }


def _tool_check_lifecycle(decision: dict[str, Any]) -> dict[str, Any]:
    has_revisit = bool(decision.get("revisit_at"))
    outcome = decision.get("outcome") or {}
    has_outcome = bool(isinstance(outcome, dict) and outcome.get("choice"))
    recommendations: list[str] = []
    if not has_revisit and not has_outcome:
        recommendations.append("Set a revisit date to evaluate how the chosen option plays out.")
    return {
        "summary": f"Lifecycle status: revisit_set={has_revisit}, outcome_saved={has_outcome}.",
        "gaps": [],
        "recommendations": recommendations,
    }


TOOL_REGISTRY: dict[str, AgentTool] = {
    "check_source_coverage": AgentTool(
        name="check_source_coverage",
        description="Verify external source count, HTTP URL presence, and publication-date coverage.",
        fn=_tool_check_source_coverage,
    ),
    "audit_scorecard": AgentTool(
        name="audit_scorecard",
        description="Check whether every option-criterion pair has a valid numeric score.",
        fn=_tool_audit_scorecard,
    ),
    "detect_assumptions": AgentTool(
        name="detect_assumptions",
        description="Check for falsification criteria, red-team critique, and change triggers.",
        fn=_tool_detect_assumptions,
    ),
    "check_lifecycle": AgentTool(
        name="check_lifecycle",
        description="Inspect whether a revisit date or outcome note is recorded.",
        fn=_tool_check_lifecycle,
    ),
}


def list_registered_tools() -> list[dict[str, str]]:
    return [
        {"name": tool.name, "description": tool.description}
        for tool in TOOL_REGISTRY.values()
    ]


def run_agent_review_loop(
    decision: dict[str, Any],
    *,
    max_iterations: int = DEFAULT_MAX_ITERATIONS,
    tool_plan: list[str] | None = None,
) -> dict[str, Any]:
    """Execute a bounded, stateful tool-calling loop with graceful failure handling."""
    bounded_max = max(1, min(int(max_iterations), MAX_ITERATIONS_CAP))
    plan = list(tool_plan) if tool_plan is not None else list(TOOL_REGISTRY.keys())

    steps: list[dict[str, Any]] = []
    gaps: list[str] = []
    recommendations: list[str] = []
    iterations = 0
    had_error = False

    steps.append({
        "iteration": 0,
        "state": "PLANNING",
        "tool": None,
        "summary": f"Planned {min(len(plan), bounded_max)} bounded check(s) (cap {bounded_max}).",
        "ok": True,
    })

    for tool_name in plan:
        if iterations >= bounded_max:
            steps.append({
                "iteration": iterations,
                "state": "STOPPED",
                "tool": None,
                "summary": f"Reached max_iterations guard ({bounded_max}).",
                "ok": True,
            })
            break

        iterations += 1
        tool = TOOL_REGISTRY.get(tool_name)
        if tool is None:
            had_error = True
            steps.append({
                "iteration": iterations,
                "state": "ERROR",
                "tool": tool_name,
                "summary": f"Unknown tool '{tool_name}' skipped safely.",
                "ok": False,
            })
            continue

        steps.append({
            "iteration": iterations,
            "state": "TOOL_CALL",
            "tool": tool.name,
            "summary": tool.description,
            "ok": True,
        })

        try:
            output = tool.fn(decision)
            steps.append({
                "iteration": iterations,
                "state": "OBSERVING",
                "tool": tool.name,
                "summary": str(output.get("summary", "Completed.")),
                "ok": True,
            })
            gaps.extend(output.get("gaps") or [])
            recommendations.extend(output.get("recommendations") or [])
        except Exception as exc:
            had_error = True
            steps.append({
                "iteration": iterations,
                "state": "ERROR",
                "tool": tool.name,
                "summary": f"Tool '{tool.name}' failed safely: {exc.__class__.__name__}",
                "ok": False,
            })

    summary = (
        f"Completed {iterations} audit tool call(s); found {len(gaps)} gap(s) "
        f"and {len(recommendations)} follow-up suggestion(s)."
    )
    steps.append({
        "iteration": iterations,
        "state": "SYNTHESIZING",
        "tool": None,
        "summary": summary,
        "ok": not had_error,
    })

    return {
        "status": "completed" if not had_error else "failed",
        "iterations": iterations,
        "max_iterations": bounded_max,
        "steps": steps,
        "synthesis": {
            "summary": summary,
            "gaps": list(dict.fromkeys(gaps)),
            "recommendations": list(dict.fromkeys(recommendations)),
        },
    }
