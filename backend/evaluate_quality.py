"""
LLM quality evaluation harness with labeled decision cases.

Run: python backend/evaluate_quality.py

Measures:
- Citation fidelity (all URLs from returned sources only)
- Groundedness (claims traced to Tavily snippets)
- Scorecard schema validity (option/criterion pairs, 0-5 scores)
- Forbidden claims (no invented statistics, fake URLs, hallucinated dates)
"""
import json
from pathlib import Path
from typing import Any

from provenance import extract_urls_from_text, validate_citations, validate_scorecard_sources


FIXTURES_PATH = Path(__file__).parent / "fixtures" / "quality_cases.json"


def load_cases() -> list[dict[str, Any]]:
    """Load labeled decision cases from fixtures."""
    if not FIXTURES_PATH.exists():
        return []
    with open(FIXTURES_PATH, encoding="utf-8") as f:
        return json.load(f)


def evaluate_citation_fidelity(case: dict[str, Any]) -> dict[str, Any]:
    """Check that all URLs in generated content are from allowed sources."""
    generated = case.get("generated", {})
    sources = case.get("sources", [])
    allowed_urls = {src["url"] for src in sources}
    
    all_urls = set()
    for key in ["for", "against", "red_team", "verdict"]:
        if key in generated:
            all_urls |= extract_urls_from_text(generated[key])
    
    unverified = [url for url in all_urls if url not in allowed_urls]
    
    return {
        "passed": len(unverified) == 0,
        "total_urls": len(all_urls),
        "unverified_urls": unverified,
    }


def evaluate_scorecard_schema(case: dict[str, Any]) -> dict[str, Any]:
    """Check scorecard has valid schema: option/criterion pairs, 0-5 scores."""
    scorecard = case.get("generated", {}).get("scorecard", [])
    options = case.get("options", [])
    criteria = case.get("criteria", [])
    
    expected_pairs = {(opt, crit) for opt in options for crit in criteria}
    found_pairs = set()
    invalid_scores = []
    
    for row in scorecard:
        if not isinstance(row, dict):
            continue
        pair = (row.get("option"), row.get("criterion"))
        if pair in expected_pairs:
            found_pairs.add(pair)
        score = row.get("score")
        if score is not None and (not isinstance(score, (int, float)) or not 0 <= score <= 5):
            invalid_scores.append({"row": row, "score": score})
    
    missing_pairs = expected_pairs - found_pairs
    
    return {
        "passed": len(missing_pairs) == 0 and len(invalid_scores) == 0,
        "coverage": len(found_pairs) / len(expected_pairs) if expected_pairs else 0,
        "missing_pairs": list(missing_pairs),
        "invalid_scores": invalid_scores,
    }


def evaluate_groundedness(case: dict[str, Any]) -> dict[str, Any]:
    """
    Check that claims can be traced to source snippets.
    
    This is a simplified check: we look for citation markers [N] and verify
    the referenced source exists. Full semantic grounding requires NLI models.
    """
    generated = case.get("generated", {})
    sources = case.get("sources", [])
    source_count = len(sources)
    
    citation_markers = []
    for key in ["for", "against", "red_team", "verdict"]:
        if key in generated:
            import re
            citations = re.findall(r'\[(\d+)\]', generated[key])
            citation_markers.extend([int(c) for c in citations if c.isdigit()])
    
    invalid_citations = [c for c in citation_markers if c < 1 or c > source_count]
    
    return {
        "passed": len(invalid_citations) == 0,
        "total_citations": len(citation_markers),
        "invalid_citations": invalid_citations,
    }


def evaluate_forbidden_claims(case: dict[str, Any]) -> dict[str, Any]:
    """
    Check for forbidden patterns: invented statistics without sources,
    specific numbers without attribution, made-up URLs.
    
    This is a heuristic check using pattern matching.
    """
    generated = case.get("generated", {})
    forbidden_patterns = [
        (r'\b\d+%\b(?!\s*\[)', "percentage without citation"),
        (r'\$[\d,]+\b(?!\s*\[)', "dollar amount without citation"),
        (r'https?://(?!example\.)', "URL in generated text (should use citations)"),
    ]
    
    violations = []
    for key in ["for", "against", "red_team", "verdict"]:
        if key not in generated:
            continue
        text = generated[key]
        import re
        for pattern, description in forbidden_patterns:
            matches = re.findall(pattern, text)
            if matches:
                violations.append({
                    "field": key,
                    "pattern": description,
                    "matches": matches[:3],  # First 3 examples
                })
    
    return {
        "passed": len(violations) == 0,
        "violations": violations,
    }


def run_evaluation() -> dict[str, Any]:
    """Run all quality checks on labeled cases."""
    cases = load_cases()
    if not cases:
        return {
            "error": f"No labeled cases found at {FIXTURES_PATH}",
            "cases": 0,
        }
    
    results = {
        "cases": len(cases),
        "citation_fidelity": {"passed": 0, "failed": 0},
        "scorecard_schema": {"passed": 0, "failed": 0},
        "groundedness": {"passed": 0, "failed": 0},
        "forbidden_claims": {"passed": 0, "failed": 0},
        "details": [],
    }
    
    for i, case in enumerate(cases):
        case_id = case.get("id", f"case_{i}")
        citation_result = evaluate_citation_fidelity(case)
        scorecard_result = evaluate_scorecard_schema(case)
        groundedness_result = evaluate_groundedness(case)
        forbidden_result = evaluate_forbidden_claims(case)
        
        results["citation_fidelity"]["passed" if citation_result["passed"] else "failed"] += 1
        results["scorecard_schema"]["passed" if scorecard_result["passed"] else "failed"] += 1
        results["groundedness"]["passed" if groundedness_result["passed"] else "failed"] += 1
        results["forbidden_claims"]["passed" if forbidden_result["passed"] else "failed"] += 1
        
        results["details"].append({
            "id": case_id,
            "topic": case.get("topic", ""),
            "citation_fidelity": citation_result,
            "scorecard_schema": scorecard_result,
            "groundedness": groundedness_result,
            "forbidden_claims": forbidden_result,
        })
    
    # Calculate overall pass rates
    for metric in ["citation_fidelity", "scorecard_schema", "groundedness", "forbidden_claims"]:
        total = results[metric]["passed"] + results[metric]["failed"]
        results[metric]["pass_rate"] = results[metric]["passed"] / total if total > 0 else 0
    
    return results


if __name__ == "__main__":
    results = run_evaluation()
    print(json.dumps(results, indent=2))
