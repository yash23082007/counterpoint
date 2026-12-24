import asyncio
import base64
import os
import random
from typing import Any

import httpx
import math

RETRYABLE_STATUSES = {429, 502, 503, 504}
RATE_LIMIT_MAX_RETRIES = 3
RATE_LIMIT_MAX_DELAY = 65.0
TRANSIENT_MAX_DELAY = 8.0


def _retry_after_seconds(response: httpx.Response, fallback: float) -> float:
    raw = response.headers.get("retry-after", "")
    try:
        seconds = float(raw)
    except ValueError:
        seconds = fallback
    return min(max(seconds, 1.0), RATE_LIMIT_MAX_DELAY)


async def _post_with_rate_limit_retry(
    client: httpx.AsyncClient,
    url: str,
    *,
    headers: dict[str, str],
    payload: dict[str, Any],
) -> httpx.Response:
    for attempt in range(RATE_LIMIT_MAX_RETRIES + 1):
        response = await client.post(url, headers=headers, json=payload)
        if response.status_code not in RETRYABLE_STATUSES or attempt == RATE_LIMIT_MAX_RETRIES:
            return response
        if response.status_code == 429:
            delay = _retry_after_seconds(response, 5.0) + random.uniform(0, 2)
        else:
            delay = min(2.0 * (attempt + 1), TRANSIENT_MAX_DELAY) + random.uniform(0, 1)
        await asyncio.sleep(delay)
    raise AssertionError("unreachable")


async def groq_completion(
    client: httpx.AsyncClient, system: str, prompt: str, json_mode: bool = False
) -> str:
    key = os.getenv("GROQ_API_KEY")
    if not key:
        raise RuntimeError("GROQ_API_KEY is not configured in backend/.env")
    payload = {
        "model": os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"),
        "temperature": 0.3 if json_mode else 0.45,
        "max_tokens": 1800 if json_mode else 1100,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": prompt},
        ],
    }
    if json_mode:
        payload["response_format"] = {"type": "json_object"}
    response = await _post_with_rate_limit_retry(
        client,
        "https://api.groq.com/openai/v1/chat/completions",
        headers={"Authorization": f"Bearer {key}"},
        payload=payload,
    )
    if response.is_error:
        raise RuntimeError(f"Groq request failed ({response.status_code})")
    data = parse_provider_json(response, "Groq")
    try:
        content = data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        raise RuntimeError("Groq returned an empty response.") from None
    if not isinstance(content, str) or not content.strip():
        raise RuntimeError("Groq returned an empty response.")
    return content


def parse_provider_json(response: httpx.Response, provider: str) -> dict[str, Any]:
    try:
        data = response.json()
    except ValueError:
        raise RuntimeError(f"{provider} returned an invalid response.") from None
    if not isinstance(data, dict):
        raise RuntimeError(f"{provider} returned an invalid response.")
    return data


EMBEDDING_MODEL = "gemini-embedding-001"


async def embed_topics(client: httpx.AsyncClient, topics: list[str]) -> list[list[float]]:
    """Embed separate topics in a bounded Gemini batch."""
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise RuntimeError("Gemini is not configured.")
    if not topics or len(topics) > 20:
        raise ValueError("An embedding batch must contain 1–20 topics.")
    model = f"models/{EMBEDDING_MODEL}"
    response = await _post_with_rate_limit_retry(
        client,
        f"https://generativelanguage.googleapis.com/v1beta/{model}:batchEmbedContents",
        headers={"x-goog-api-key": key},
        payload={"requests": [
            {"model": model, "content": {"parts": [{"text": topic}]},
             "taskType": "SEMANTIC_SIMILARITY", "outputDimensionality": 768}
            for topic in topics
        ]},
    )
    if response.is_error:
        raise RuntimeError("The embedding provider could not complete the request.")
    data = parse_provider_json(response, "Gemini")
    embeddings = data.get("embeddings")
    if not isinstance(embeddings, list) or len(embeddings) != len(topics):
        raise RuntimeError("The embedding provider returned an invalid batch.")
    vectors = []
    for embedding in embeddings:
        values = embedding.get("values") if isinstance(embedding, dict) else None
        if not isinstance(values, list) or len(values) != 768 or any(
            isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) for v in values
        ):
            raise RuntimeError("The embedding provider returned an invalid vector.")
        vectors.append(values)
    return vectors


async def gemini_completion(
    client: httpx.AsyncClient,
    prompt: str,
    image: tuple[str, bytes] | None = None,
    system_prompt: str = "You are an impartial decision judge. Be specific, balanced and candid about uncertainty. Do not invent facts, statistics, citations, or personal knowledge. Distinguish assumptions from established information.",
) -> str:
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise RuntimeError("GEMINI_API_KEY is not configured in backend/.env")
    response = await _post_with_rate_limit_retry(
        client,
        f"https://generativelanguage.googleapis.com/v1beta/models/{os.getenv('GEMINI_MODEL', 'gemini-2.0-flash-exp')}:generateContent",
        headers={"x-goog-api-key": key},
        payload={
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{
                "role": "user",
                "parts": (
                    [{"text": prompt}]
                    + ([{
                        "inline_data": {
                            "mime_type": image[0],
                            "data": base64.b64encode(image[1]).decode("ascii"),
                        }
                    }] if image else [])
                ),
            }],
            "generationConfig": {"temperature": 0.25, "maxOutputTokens": 2000},
        },
    )
    if response.is_error:
        raise RuntimeError(f"Gemini request failed ({response.status_code})")
    data = parse_provider_json(response, "Gemini")
    try:
        content = "".join(
            part.get("text", "") for part in data["candidates"][0]["content"]["parts"]
        )
    except (KeyError, IndexError, TypeError, AttributeError):
        raise RuntimeError(
            "Gemini returned an empty response. Please try again."
        ) from None
    if not content.strip():
        raise RuntimeError("Gemini returned an empty response. Please try again.")
    return content


async def tavily_search(
    client: httpx.AsyncClient, query: str
) -> list[dict[str, str | None]]:
    key = os.getenv("TAVILY_API_KEY")
    if not key:
        raise RuntimeError("TAVILY_API_KEY is not configured in backend/.env")
    response = await _post_with_rate_limit_retry(
        client,
        "https://api.tavily.com/search",
        headers={"Authorization": f"Bearer {key}"},
        payload={
            "query": query,
            "search_depth": "basic",
            "max_results": 5,
            "topic": "general",
        },
    )
    if response.is_error:
        raise RuntimeError(f"Tavily search failed ({response.status_code})")
    data = parse_provider_json(response, "Tavily")
    results = data.get("results", [])
    if not isinstance(results, list):
        raise RuntimeError("Tavily returned an invalid response.")
    return [
        {
            "title": item.get("title", "Source"),
            "url": item.get("url", ""),
            "content": item.get("content", ""),
            "published_date": item.get("published_date"),
        }
        for item in results
        if isinstance(item, dict) and item.get("url") and item.get("content")
    ]
