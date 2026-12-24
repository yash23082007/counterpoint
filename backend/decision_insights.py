"""Local, per-account descriptive statistics and TF-IDF retrieval."""
from collections import Counter
import math
import re
from datetime import datetime, timezone

STOP_WORDS = frozenset("a an the to of and or in on for is it i my should do be with at a if".split())


def terms(text: str) -> Counter:
    return Counter(word for word in re.findall(r"[\w]+", text.lower())
                   if len(word) > 1 and word not in STOP_WORDS)


def similar_decisions(query: str, decisions: list[dict], limit: int = 3) -> list[dict]:
    """Rank topics with corpus-weighted cosine similarity. No external calls."""
    documents = [terms(item["topic"]) for item in decisions]
    query_terms = terms(query)
    if not documents or not query_terms:
        return []
    frequency = Counter(term for doc in documents for term in doc)
    def vector(counts):
        return {term: (1 + math.log(count)) * (1 + math.log((1 + len(documents)) / (1 + frequency[term])))
                for term, count in counts.items()}
    def norm(values):
        return math.sqrt(sum(value * value for value in values.values()))
    q = vector(query_terms)
    qnorm = norm(q)
    ranked = []
    for item, doc in zip(decisions, documents):
        v = vector(doc)
        denominator = qnorm * norm(v)
        score = sum(value * v.get(term, 0) for term, value in q.items()) / denominator if denominator else 0
        if score > 0:
            ranked.append({"id": item["id"], "topic": item["topic"], "similarity": round(score, 3)})
    return sorted(ranked, key=lambda item: item["similarity"], reverse=True)[:limit]


def summarize_outcomes(outcomes: list[dict]) -> dict:
    ratings = Counter(item.get("usefulness") for item in outcomes)
    rated = sum(ratings[label] for label in ("yes", "partly", "no"))
    return {"recorded": sum(bool(item.get("choice")) for item in outcomes),
            "rated": rated, "helpful": ratings["yes"],
            "partly": ratings["partly"], "unhelpful": ratings["no"]}


def semantic_rank(query: list[float], documents: list[dict], limit: int = 5) -> list[dict]:
    """Rank embedding vectors by cosine similarity, including non-overlapping text."""
    def cosine(left, right):
        if len(left) != len(right):
            return 0.0
        denominator = math.sqrt(sum(x*x for x in left) * sum(x*x for x in right))
        return sum(x*y for x, y in zip(left, right)) / denominator if denominator else 0.0

    ranked = [{"id": item["id"], "topic": item["topic"],
               "similarity": round(cosine(query, item["vector"]), 3)} for item in documents]
    return sorted(ranked, key=lambda item: item["similarity"], reverse=True)[:limit]


def monthly_activity(records: list[dict], now: int) -> list[dict]:
    """Six UTC calendar months of decision creation and latest outcome updates."""
    today = datetime.fromtimestamp(now, timezone.utc)
    current = today.year * 12 + today.month - 1
    months = {}
    for index in range(current - 5, current + 1):
        year, month = divmod(index, 12)
        label = f"{year:04d}-{month + 1:02d}"
        months[label] = {"month": label, "decisions": 0, "outcomes": 0}
    for record in records:
        for stamp, field in ((record.get("created_at"), "decisions"),
                             (record.get("outcome_updated_at"), "outcomes")):
            if isinstance(stamp, int) and stamp > 0:
                label = datetime.fromtimestamp(stamp, timezone.utc).strftime("%Y-%m")
                if label in months:
                    months[label][field] += 1
    return list(months.values())
