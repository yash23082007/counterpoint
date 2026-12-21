"""Request-local workflow events for the optional streaming response."""
from contextvars import ContextVar
import asyncio
import json

from fastapi import HTTPException
from fastapi.responses import StreamingResponse

event_queue: ContextVar[asyncio.Queue | None] = ContextVar("workflow_events", default=None)


def emit(event: dict):
    queue = event_queue.get()
    if queue is not None:
        queue.put_nowait(event)


def stream_workflow(operation):
    async def events():
        queue = asyncio.Queue()

        async def run():
            token = event_queue.set(queue)
            try:
                emit({"type": "result", "data": await operation()})
            except HTTPException as exc:
                emit({"type": "error", "detail": exc.detail})
            except Exception:
                emit({"type": "error", "detail": "The analysis could not be completed. Please try again."})
            finally:
                queue.put_nowait(None)
                event_queue.reset(token)

        task = asyncio.create_task(run())
        try:
            while (event := await queue.get()) is not None:
                yield json.dumps(event, ensure_ascii=False) + "\n"
        finally:
            if not task.done():
                task.cancel()
            await asyncio.gather(task, return_exceptions=True)

    return StreamingResponse(events(), media_type="application/x-ndjson", headers={"Cache-Control": "no-cache"})
