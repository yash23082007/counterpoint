"""Tests for citation provenance validation."""
import unittest
from provenance import extract_urls_from_text, validate_citations, validate_scorecard_sources


class ProvenanceTests(unittest.TestCase):
    def test_extract_urls_from_markdown_and_plain_text(self):
        text = """
        Check this study [1](https://example.org/study1).
        Also see https://example.org/study2 for details.
        Another link: [text](https://fake.com/invented)
        """
        urls = extract_urls_from_text(text)
        self.assertEqual(
            urls,
            {
                "https://example.org/study1",
                "https://example.org/study2",
                "https://fake.com/invented",
            },
        )

    def test_validate_citations_rejects_unverified_urls(self):
        content = {
            "for": "Research shows benefits [1]. Also see https://fake.com/invented.",
            "against": "Costs are high according to [link](https://unverified.org/page).",
        }
        allowed_sources = [
            {"url": "https://example.org/study1", "title": "Study 1"}
        ]
        
        sanitized, unverified = validate_citations(content, allowed_sources)
        
        self.assertIn("CITATION UNVERIFIED", sanitized["for"])
        self.assertIn("CITATION UNVERIFIED", sanitized["against"])
        self.assertEqual(len(unverified), 2)
        self.assertIn("https://fake.com/invented", unverified)
        self.assertIn("https://unverified.org/page", unverified)

    def test_validate_citations_allows_verified_urls(self):
        content = {
            "verdict": "According to [study](https://example.org/study1), the data is clear."
        }
        allowed_sources = [
            {"url": "https://example.org/study1", "title": "Study 1"}
        ]
        
        sanitized, unverified = validate_citations(content, allowed_sources)
        
        self.assertNotIn("CITATION UNVERIFIED", sanitized["verdict"])
        self.assertEqual(len(unverified), 0)

    def test_validate_scorecard_sources_removes_invalid_citations(self):
        scorecard = [
            {"option": "A", "criterion": "Cost", "score": 4, "sources": [1, 2, 99]},
            {"option": "B", "criterion": "Cost", "score": 3, "sources": [1]},
        ]
        source_count = 2
        
        sanitized = validate_scorecard_sources(scorecard, source_count)
        
        self.assertEqual(sanitized[0]["sources"], [1, 2])
        self.assertEqual(sanitized[1]["sources"], [1])

    def test_validate_citations_handles_nested_structures(self):
        content = {
            "analysis": {
                "summary": "See https://fake.com/page for details."
            }
        }
        allowed_sources = []
        
        sanitized, unverified = validate_citations(content, allowed_sources)
        
        self.assertIn("CITATION UNVERIFIED", sanitized["analysis"]["summary"])
        self.assertIn("https://fake.com/page", unverified)


if __name__ == "__main__":
    unittest.main()
