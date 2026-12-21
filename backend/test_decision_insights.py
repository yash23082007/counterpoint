import asyncio
import json
import unittest

from decision_insights import similar_decisions, summarize_outcomes
from workflow_events import emit, stream_workflow


class InsightTests(unittest.TestCase):
    def test_similarity_ranks_shared_topics_and_ignores_empty_queries(self):
        decisions = [
            {"id": 1, "topic": "Move to Boston for work"},
            {"id": 2, "topic": "Buy a laptop for university"},
        ]
        matches = similar_decisions("Move to Boston", decisions)
        self.assertEqual([item["id"] for item in matches], [1])
        self.assertEqual(similar_decisions("the or a", decisions), [])
        self.assertLessEqual(matches[0]["similarity"], 1)

    def test_outcome_summary_excludes_unrated_feedback(self):
        result = summarize_outcomes([
            {}, {"choice": "A", "usefulness": "yes"},
            {"choice": "B", "usefulness": "partly"}, {"choice": "C"},
        ])
        self.assertEqual(result, {"recorded": 3, "rated": 2, "helpful": 1, "partly": 1, "unhelpful": 0})

    def test_stream_emits_stages_and_result(self):
        async def operation():
            emit({"type": "stage", "stage": "frame", "status": "running"})
            return {"id": 12}

        async def collect():
            response = stream_workflow(operation)
            return [json.loads(line) async for line in response.body_iterator]

        events = asyncio.run(collect())
        self.assertEqual(events[0]["type"], "stage")
        self.assertEqual(events[-1], {"type": "result", "data": {"id": 12}})


if __name__ == "__main__":
    unittest.main()
