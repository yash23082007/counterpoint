"""Trace ID and telemetry for analysis workflows."""
import secrets
import time
from contextvars import ContextVar
from typing import Any

trace_context: ContextVar[dict[str, Any] | None] = ContextVar("trace_context", default=None)


def new_trace_id() -> str:
    """Generate a unique trace ID for this analysis."""
    return secrets.token_urlsafe(16)


def start_trace(trace_id: str, topic: str, user_id: int) -> dict[str, Any]:
    """Initialize trace context for the current request."""
    ctx = {
        "trace_id": trace_id,
        "topic": topic,
        "user_id": user_id,
        "started_at": time.time(),
        "stages": {},
        "providers": {},
        "errors": [],
    }
    trace_context.set(ctx)
    return ctx


def record_stage(stage: str, duration_ms: float, provider: str = "", model: str = "", tokens: int | None = None):
    """Record timing for a workflow stage."""
    ctx = trace_context.get()
    if ctx is None:
        return
    ctx["stages"][stage] = {
        "duration_ms": round(duration_ms, 2),
        "provider": provider,
        "model": model,
        "tokens": tokens,
    }
    if provider:
        if provider not in ctx["providers"]:
            ctx["providers"][provider] = {"calls": 0, "total_ms": 0.0, "tokens": 0}
        ctx["providers"][provider]["calls"] += 1
        ctx["providers"][provider]["total_ms"] += duration_ms
        if tokens:
            ctx["providers"][provider]["tokens"] += tokens


def record_error(stage: str, error: str):
    """Record an error during a workflow stage."""
    ctx = trace_context.get()
    if ctx is None:
        return
    ctx["errors"].append({"stage": stage, "error": error})


def get_trace() -> dict[str, Any] | None:
    """Get the current trace context."""
    return trace_context.get()


def finish_trace() -> dict[str, Any] | None:
    """Finalize trace and return summary."""
    ctx = trace_context.get()
    if ctx is None:
        return None
    ctx["duration_ms"] = round((time.time() - ctx["started_at"]) * 1000, 2)
    return ctx
