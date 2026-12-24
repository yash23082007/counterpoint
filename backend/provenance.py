"""Citation provenance validation: reject URLs not returned by Tavily."""
import re
from typing import Any


def extract_urls_from_text(text: str) -> set[str]:
    """Extract all URLs from markdown-style links and plain URLs in text."""
    # Match markdown links: [text](url)
    markdown_urls = set(re.findall(r'\[(?:[^\]]+)\]\(([^)]+)\)', text))
    # Match plain URLs: http(s)://... but not trailing punctuation
    urls = set(re.findall(r'https?://[^\s<>"{}|\\^`\[\])]+', text))
    # Remove trailing punctuation from plain URLs
    cleaned_urls = set()
    for url in urls:
        url = url.rstrip('.,;:!?')
        cleaned_urls.add(url)
    return markdown_urls | cleaned_urls


def validate_citations(
    generated_content: dict[str, Any],
    allowed_sources: list[dict[str, str]],
) -> tuple[dict[str, Any], list[str]]:
    """
    Validate that all URLs in generated content are from allowed Tavily sources.
    
    Returns:
        (sanitized_content, unverified_urls)
        
    If any URL is not in allowed_sources, it's replaced with a warning.
    """
    allowed_urls = {source["url"] for source in allowed_sources if "url" in source}
    unverified = []
    
    def sanitize_text(text: str) -> str:
        if not isinstance(text, str):
            return text
        found_urls = extract_urls_from_text(text)
        sanitized = text
        for url in found_urls:
            if url not in allowed_urls:
                unverified.append(url)
                # Replace unverified URL with a warning
                sanitized = sanitized.replace(
                    url,
                    f"[CITATION UNVERIFIED: source not returned by search]"
                )
        return sanitized
    
    sanitized = {}
    for key, value in generated_content.items():
        if isinstance(value, str):
            sanitized[key] = sanitize_text(value)
        elif isinstance(value, dict):
            sanitized[key], nested_unverified = validate_citations(value, allowed_sources)
            unverified.extend(nested_unverified)
        elif isinstance(value, list):
            sanitized[key] = [
                sanitize_text(item) if isinstance(item, str) else item
                for item in value
            ]
        else:
            sanitized[key] = value
    
    return sanitized, unverified


def validate_scorecard_sources(
    scorecard: list[dict[str, Any]],
    source_count: int,
) -> list[dict[str, Any]]:
    """
    Validate that scorecard source citations are within bounds [1, source_count].
    
    Returns sanitized scorecard with invalid sources removed.
    """
    sanitized = []
    for row in scorecard:
        if not isinstance(row, dict):
            continue
        sanitized_row = row.copy()
        if "sources" in row and isinstance(row["sources"], list):
            sanitized_row["sources"] = [
                num for num in row["sources"]
                if isinstance(num, int) and 1 <= num <= source_count
            ]
        sanitized.append(sanitized_row)
    return sanitized
