from typing import Any


def calculate_weighted_totals(
    options: list[str],
    criteria: list[str],
    weights: dict[str, int],
    scorecard: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    options = options if isinstance(options, list) else []
    criteria = criteria if isinstance(criteria, list) else []
    weights = weights if isinstance(weights, dict) else {}
    scorecard = scorecard if isinstance(scorecard, list) else []
    totals = []
    for option in options:
        scored = [
            row
            for row in scorecard
            if isinstance(row, dict)
            and row.get("option") == option
            and row.get("criterion") in criteria
            and isinstance(row.get("score"), (int, float))
            and not isinstance(row.get("score"), bool)
            and 0 <= row["score"] <= 5
        ]
        row_weights = []
        for row in scored:
            weight = weights.get(row["criterion"], 2)
            row_weights.append(
                max(1, min(3, weight))
                if isinstance(weight, int) and not isinstance(weight, bool)
                else 2
            )
        total_weight = sum(row_weights)
        weighted_score = (
            sum(row["score"] * weight for row, weight in zip(scored, row_weights))
            / total_weight
            if total_weight
            else None
        )
        totals.append({
            "option": option,
            "weighted_score": round(weighted_score, 2) if weighted_score is not None else None,
            "scored_criteria": len(scored),
            "total_criteria": len(criteria),
        })
    return totals


def normalize_scorecard_rows(
    score_rows: Any,
    options: list[str],
    criteria: list[str],
    source_count: int,
) -> tuple[list[dict[str, Any]], bool]:
    valid_scores = []
    seen_comparisons = set()
    if isinstance(score_rows, list):
        for row in score_rows:
            if (
                not isinstance(row, dict)
                or row.get("criterion") not in criteria
                or row.get("option") not in options
            ):
                continue
            pair = (row["option"], row["criterion"])
            if pair in seen_comparisons:
                continue
            score = row.get("score")
            if (
                isinstance(score, bool)
                or not isinstance(score, (int, float))
                or not 0 <= score <= 5
            ):
                continue
            seen_comparisons.add(pair)
            valid_scores.append({
                "option": row["option"],
                "criterion": row["criterion"],
                "score": score,
                "reasoning": str(row.get("reasoning", ""))[:500],
                "sources": [
                    number
                    for number in row.get("sources", [])
                    if isinstance(number, int)
                    and not isinstance(number, bool)
                    and 1 <= number <= source_count
                ] if isinstance(row.get("sources", []), list) else [],
            })
    expected_pairs = {
        (option, criterion) for option in options for criterion in criteria
    }
    missing_pairs = expected_pairs - seen_comparisons
    for option, criterion in sorted(missing_pairs):
        valid_scores.append({
            "option": option,
            "criterion": criterion,
            "score": None,
            "reasoning": "No estimate was returned for this comparison.",
            "sources": [],
        })
    valid_scores.sort(
        key=lambda row: (options.index(row["option"]), criteria.index(row["criterion"]))
    )
    return valid_scores, bool(missing_pairs)
