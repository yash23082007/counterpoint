import unittest

from documents import DocumentValidationError, MAX_DOCUMENT_BYTES, parse_document
from agent_loop import list_registered_tools, run_agent_review_loop


class DocumentParserTests(unittest.TestCase):
    def test_parse_markdown_document(self):
        result = parse_document("notes.md", b"# Brief\n\nBudget is $50k.")
        self.assertEqual(result["filename"], "notes.md")
        self.assertEqual(result["mime_type"], "text/markdown")
        self.assertEqual(result["word_count"], 5)
        self.assertIn("Budget is $50k.", result["extracted_text"])

    def test_parse_csv_document(self):
        result = parse_document("options.csv", b"Option,Cost\nAlpha,100\nBeta,200\n")
        self.assertEqual(result["mime_type"], "text/csv")
        self.assertIn("Alpha | 100", result["extracted_text"])

    def test_parse_json_validation(self):
        with self.assertRaises(DocumentValidationError):
            parse_document("bad.json", b"{not valid json")

    def test_reject_unsupported_extension(self):
        with self.assertRaises(DocumentValidationError):
            parse_document("malware.exe", b"MZ")

    def test_reject_oversized_document(self):
        with self.assertRaises(DocumentValidationError):
            parse_document("big.txt", b"a" * (MAX_DOCUMENT_BYTES + 1))

    def test_reject_invalid_pdf_header(self):
        with self.assertRaises(DocumentValidationError):
            parse_document("fake.pdf", b"not a pdf")


class AgentLoopTests(unittest.TestCase):
    def test_lists_registered_tools(self):
        tools = list_registered_tools()
        names = {t["name"] for t in tools}
        self.assertIn("check_source_coverage", names)
        self.assertIn("audit_scorecard", names)
        self.assertIn("detect_assumptions", names)

    def test_completed_loop_respects_max_iterations(self):
        decision = {
            "topic": "Adopt Rust or Go",
            "criteria": ["Speed", "Hiring"],
            "options": ["Rust", "Go"],
            "sources": [{"url": "https://example.com/a", "published_date": "2026-01-01"}],
            "scorecard": [
                {"option": "Rust", "criterion": "Speed", "score": 5},
                {"option": "Go", "criterion": "Hiring", "score": 4},
            ],
            "mind_changer": "Team hiring takes > 6 months",
            "red_team": "Memory safety gains may be overstated for I/O bound APIs.",
            "change_triggers": ["Hiring pipeline stalls"],
        }
        result = run_agent_review_loop(decision, max_iterations=2)
        self.assertEqual(result["status"], "completed")
        self.assertEqual(result["iterations"], 2)
        states = [step["state"] for step in result["steps"]]
        self.assertEqual(states[0], "PLANNING")
        self.assertIn("STOPPED", states)
        self.assertEqual(states[-1], "SYNTHESIZING")

    def test_unknown_tool_fails_gracefully(self):
        result = run_agent_review_loop({}, tool_plan=["nonexistent_tool"])
        self.assertEqual(result["status"], "failed")
        self.assertTrue(any(s["state"] == "ERROR" for s in result["steps"]))


if __name__ == "__main__":
    unittest.main()
