"""Reproducible toy retrieval benchmark. Run: python evaluate_retrieval.py."""
from decision_insights import similar_decisions, terms

TOPICS = [
    "Move to Boston for a new job",
    "Buy a laptop for university",
    "Choose a mortgage fixed interest rate",
    "Take a remote position or commute",
    "Select an online data science course",
    "Replace my old electric bicycle",
    "Renew the apartment lease or move",
    "Upgrade a laptop for video editing",
]

# Each query has one manually designated relevant topic index.
QUERIES = [
    ("New job in Boston", 0),
    ("University laptop purchase", 1),
    ("Fixed rate mortgage", 2),
    ("Remote job versus commute", 3),
    ("Online data science classes", 4),
    ("Replace electric bicycle", 5),
    ("Apartment lease renewal", 6),
    ("Laptop video editing upgrade", 7),
]


def evaluate():
    documents = [{"id": i, "topic": topic} for i, topic in enumerate(TOPICS)]
    results = {"tf_idf": [], "word_overlap": []}
    for query, relevant in QUERIES:
        ranked = [item["id"] for item in similar_decisions(query, documents, len(documents))]
        words = set(terms(query))
        baseline = sorted(documents, key=lambda d: len(words & set(terms(d["topic"]))), reverse=True)
        baseline = [d["id"] for d in baseline if words & set(terms(d["topic"]))]
        for name, ids in (("tf_idf", ranked), ("word_overlap", baseline)):
            results[name].append(ids.index(relevant) + 1 if relevant in ids else None)
    return {
        name: {
            "queries": len(ranks),
            "top_1": sum(rank == 1 for rank in ranks) / len(ranks),
            "mean_reciprocal_rank": sum(1 / rank if rank else 0 for rank in ranks) / len(ranks),
        }
        for name, ranks in results.items()
    }


if __name__ == "__main__":
    import json
    print(json.dumps(evaluate(), indent=2))
