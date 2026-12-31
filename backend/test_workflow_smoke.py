import json
import os
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from starlette.requests import Request


_database_dir = tempfile.TemporaryDirectory(prefix="counterpoint-smoke-")
os.environ["DATABASE_PATH"] = str(Path(_database_dir.name) / "smoke.db")
os.environ["GROQ_API_KEY"] = "smoke-test-key"
os.environ["GEMINI_API_KEY"] = "smoke-test-key"
os.environ["TAVILY_API_KEY"] = "smoke-test-key"
os.environ.pop("TRUSTED_PROXY_CIDRS", None)

import main as api  # noqa: E402


class WorkflowSmokeTest(unittest.TestCase):
    def test_offline_recovery_rotates_and_invalidates_sessions(self):
        with (tempfile.TemporaryDirectory() as directory,
              patch.object(api, "DB_PATH", str(Path(directory) / "offline.db")),
              patch.object(api, "RESEND_API_KEY", None), TestClient(api.app) as client):
            api.initialize_db()
            credentials = {"email": "offline@example.org", "password": "original-password"}
            signup = client.post("/api/auth/signup", json=credentials)
            code = signup.json()["recovery_code"]
            self.assertEqual(len(code), 43)
            current = client.get("/api/auth/me")
            self.assertNotIn(code, current.text)
            self.assertFalse(current.json()["email_recovery"])
            reset = {"token": code, "password": "replacement-password"}
            result = client.post("/api/auth/reset-password", json=reset)
            self.assertEqual(result.headers["cache-control"], "no-store")
            self.assertNotEqual(code, result.json()["recovery_code"])
            self.assertIsNone(client.get("/api/auth/me").json()["user"])
            self.assertEqual(client.post("/api/auth/reset-password", json=reset).status_code, 400)
            credentials["password"] = reset["password"]
            self.assertEqual(client.post("/api/auth/login", json=credentials).status_code, 200)

    def test_password_recovery(self):
        import httpx

        with (
            tempfile.TemporaryDirectory() as directory,
            patch.object(api, "DB_PATH", str(Path(directory) / "recovery.db")),
            patch.object(api, "RESET_FROM", "reset@example.org"),
            patch.object(api, "RESEND_API_KEY", "test"),
            patch.object(api, "APP_ORIGIN", "https://app.example.org"),
            patch.object(httpx.AsyncClient, "post") as mail,
            TestClient(api.app) as client,
        ):
            api.initialize_db()
            mail.return_value = httpx.Response(200, request=httpx.Request("POST", "https://example.org"))
            email = "recover@example.org"
            original = {"email": email, "password": "example-original"}
            self.assertEqual(client.post("/api/auth/signup", json=original).status_code, 200)
            forgot = "/api/auth/forgot-password"
            reset = "/api/auth/reset-password"
            unknown = client.post(forgot, json={"email": "unknown@example.org"})
            self.assertEqual(unknown.status_code, 200)
            mail.assert_not_called()

            def request_link():
                response = client.post(forgot, json={"email": email.upper()})
                self.assertEqual(response.json(), unknown.json())
                message = mail.call_args.kwargs["json"]
                self.assertEqual(message["to"], [email])
                link = message["text"].splitlines()[2]
                self.assertTrue(link.startswith("https://app.example.org/reset-password#token="))
                token = link.split("#token=")[1]
                self.assertNotIn(token, response.text)
                with api.connect_db() as db:
                    stored = db.execute("SELECT token_hash FROM password_resets").fetchone()[0]
                    self.assertEqual(stored, api.hashlib.sha256(token.encode()).hexdigest())
                return {"token": token, "password": "example-new-password"}

            expired = request_link()
            with api.connect_db() as db:
                db.execute("UPDATE password_resets SET expires_at = 0")
            self.assertEqual(client.post(reset, json=expired).status_code, 400)
            replaced = request_link()
            valid = request_link()
            self.assertEqual(client.post(reset, json=replaced).status_code, 400)
            self.assertEqual(client.post(reset, json={**valid, "password": "short"}).status_code, 422)
            self.assertIsNotNone(client.get("/api/auth/me").json()["user"])
            self.assertEqual(client.post(reset, json=valid).status_code, 200)
            self.assertIsNone(client.get("/api/auth/me").json()["user"])
            self.assertEqual(client.post(reset, json=valid).status_code, 400)
            self.assertEqual(client.post("/api/auth/login", json=original).status_code, 401)
            updated = {"email": email, "password": valid["password"]}
            self.assertEqual(client.post("/api/auth/login", json=updated).status_code, 200)
            self.assertEqual(client.post(forgot, json={"email": email}).json(), unknown.json())
            self.assertEqual(mail.call_count, 3)
            with patch.object(api, "RESEND_API_KEY", None):
                self.assertEqual(client.post(forgot, json={"email": email}).status_code, 503)

    def test_streamed_research_focus_and_followup(self):
        queries = []

        async def search(_client, query):
            queries.append(query)
            return [{"title": f"Source {len(queries)}", "url": f"https://example.org/{len(queries)}",
                     "content": "Example evidence", "published_date": None}]

        async def groq(_client, system, _prompt, json_mode=False):
            if system.startswith("You are the decision framer"):
                return "Decision frame\nRESEARCH_FOCUS: 2"
            if system.startswith("You are the evidence researcher"):
                return "Review [1]\nFOLLOWUP_CRITERION: 1"
            if json_mode:
                return json.dumps({"confidence": "Medium", "scorecard": [], "change_triggers": []})
            return "Role response"

        async def gemini(_client, _prompt, **_kwargs):
            return "Recommendation"

        with (patch.object(api, "tavily_search", search),
              patch.object(api, "groq_completion", groq),
              patch.object(api, "gemini_completion", gemini),
              TestClient(api.app) as client):
            signup = client.post("/api/auth/signup", json={"email": "stream@example.org", "password": "long-enough-stream-pass"})
            client.headers["X-CSRF-Token"] = signup.headers["X-CSRF-Token"]
            response = client.post("/api/debate?stream=true", json={
                "topic": "Should I change my commute?", "criteria": ["Cost", "Time"],
                "options": ["Train", "Drive"],
            })
            self.assertEqual(response.status_code, 200)
            events = [json.loads(line) for line in response.text.splitlines()]
            self.assertEqual(events[-1]["type"], "result")
            result = events[-1]["data"]
            self.assertEqual(result["analysis"]["workflow"]["research_focus"], "Time")
            self.assertEqual(result["analysis"]["workflow"]["followup_criterion"], "Cost")
            self.assertEqual(len(result["sources"]), 2)
            self.assertEqual(len(queries), 2)
            self.assertIn("Time", queries[0])
            self.assertIn("Cost", queries[1])
            self.assertTrue(any(e.get("stage") == "judge" and e.get("status") == "complete" for e in events))
            self.assertEqual(client.get("/api/insights").json()["decisions"], 1)
            self.assertEqual(client.get(f"/api/decisions/{result['id']}").status_code, 200)

    def test_scorecard_normalization_rejects_bad_rows_and_fills_missing_pairs(self):
        rows, has_missing = api.normalize_scorecard_rows(
            [
                {"option": "B", "criterion": "Time", "score": 3, "sources": [1, True, 9]},
                {"option": "B", "criterion": "Time", "score": 4},
                {"option": "A", "criterion": "Cost", "score": True},
                {"option": "A", "criterion": "Time", "score": "4"},
                {"option": "B", "criterion": "Cost", "score": 6},
                {"option": "Unknown", "criterion": "Cost", "score": 2},
                {"option": "A", "criterion": "Unknown", "score": 2},
            ],
            ["A", "B"],
            ["Cost", "Time"],
            2,
        )

        self.assertTrue(has_missing)
        self.assertEqual(
            [(row["option"], row["criterion"], row["score"]) for row in rows],
            [
                ("A", "Cost", None),
                ("A", "Time", None),
                ("B", "Cost", None),
                ("B", "Time", 3),
            ],
        )
        self.assertEqual(rows[-1]["sources"], [1])

    def test_auth_lifecycle_and_attempt_window(self):
        def fake_digest(password, salt):
            import hashlib

            return hashlib.sha256(password.encode("utf-8") + salt).digest()

        with (
            patch.object(api, "password_digest", fake_digest),
            TestClient(api.app) as client,
        ):
            signup = client.post("/api/auth/signup", json={
                "email": "auth-lifecycle@example.org",
                "password": "valid-password-123",
            })
            self.assertEqual(signup.status_code, 200, signup.text)
            duplicate = client.post("/api/auth/signup", json={
                "email": "AUTH-LIFECYCLE@example.org",
                "password": "valid-password-123",
            })
            self.assertEqual(duplicate.status_code, 409)

            invalid_login = client.post("/api/auth/login", json={
                "email": "auth-lifecycle@example.org",
                "password": "incorrect-password",
            })
            self.assertEqual(invalid_login.status_code, 401)
            login = client.post("/api/auth/login", json={
                "email": "auth-lifecycle@example.org",
                "password": "valid-password-123",
            })
            self.assertEqual(login.status_code, 200, login.text)
            self.assertIsNotNone(client.get("/api/auth/me").json()["user"])

            client.post("/api/auth/logout", headers={"X-CSRF-Token": login.headers["X-CSRF-Token"]})
            self.assertIsNone(client.get("/api/auth/me").json()["user"])

            expired_login = client.post("/api/auth/login", json={
                "email": "auth-lifecycle@example.org",
                "password": "valid-password-123",
            })
            self.assertEqual(expired_login.status_code, 200)
            token = client.cookies.get(api.SESSION_COOKIE)
            with api.connect_db() as db:
                db.execute(
                    "UPDATE sessions SET expires_at = ? WHERE token_hash = ?",
                    (
                        int(time.time()) - 1,
                        api.hashlib.sha256(token.encode()).hexdigest(),
                    ),
                )
            self.assertIsNone(client.get("/api/auth/me").json()["user"])

        now = [1_700_000_000]
        with patch.object(api.time, "time", side_effect=lambda: now[0]):
            self.assertTrue(api.consume_auth_attempt("test-window", maximum=2))
            self.assertTrue(api.consume_auth_attempt("test-window", maximum=2))
            self.assertFalse(api.consume_auth_attempt("test-window", maximum=2))
            now[0] += 900
            self.assertTrue(api.consume_auth_attempt("test-window", maximum=2))

    def test_provider_json_parse_errors_are_normalized(self):
        import httpx

        with self.assertRaisesRegex(RuntimeError, "Groq returned an invalid response"):
            api.parse_provider_json(
                httpx.Response(200, content=b"not-json"),
                "Groq",
            )

        self.assertEqual(
            api.parse_provider_json(
                httpx.Response(200, json={"ok": True}),
                "Groq",
            ),
            {"ok": True},
        )

    def test_analysis_provider_errors_use_a_stable_client_message(self):
        async def fail_provider(*_args, **_kwargs):
            raise RuntimeError("provider response leaked sensitive request details")

        with (
            patch.object(api, "groq_completion", fail_provider),
            TestClient(api.app) as client,
        ):
            signup = client.post("/api/auth/signup", json={
                "email": "provider-error@example.org",
                "password": "long-enough-provider-pass",
            })
            self.assertEqual(signup.status_code, 200, signup.text)
            client.headers["X-CSRF-Token"] = signup.headers["X-CSRF-Token"]
            response = client.post("/api/debate", json={
                "topic": "Should I take the new role?",
                "criteria": ["Growth"],
                "options": ["Take the role", "Stay"],
            })

        self.assertEqual(response.status_code, 502)
        self.assertEqual(
            response.json()["detail"],
            "An AI provider could not complete this analysis. Please try again.",
        )
        self.assertNotIn("sensitive request details", response.text)

    def test_analysis_privacy_comparison_and_proxy_ip(self):
        observed = {"queries": [], "judge_prompt": ""}

        async def fake_search(_client, query):
            observed["queries"].append(query)
            return [{
                "title": "Example evidence",
                "url": "https://example.org/evidence",
                "content": "A relevant search snippet.",
            }]

        async def fake_groq(_client, system, prompt, json_mode=False):
            if json_mode:
                rows = [
                    {"option": "Keep current role", "criterion": "Budget", "score": 4, "reasoning": "Fits the budget [1]", "sources": [1]},
                    {"option": "Keep current role", "criterion": "Time", "score": True, "reasoning": "Invalid boolean score", "sources": []},
                    {"option": "Join startup", "criterion": "Budget", "score": 2, "reasoning": "Income uncertainty", "sources": []},
                    {"option": "Join startup", "criterion": "Time", "score": "unknown", "reasoning": "No valid estimate", "sources": []},
                ]
                return json.dumps({"confidence": "High", "scorecard": rows, "change_triggers": []})
            if system.startswith("You are the decision framer"):
                return "Decision frame\nUnknown: start date\nResearch angles: salary"
            if system.startswith("You are the evidence researcher"):
                return "Evidence is limited [1]."
            if "red-team reviewer" in system:
                return "Verify the offer terms."
            if "IN FAVOR" in system:
                return "Case for: growth."
            if "AGAINST" in system:
                return "Case against: risk."
            return "Role output."

        async def fake_gemini(_client, prompt, **_kwargs):
            observed["judge_prompt"] = prompt
            return "Recommendation\nCompare the options carefully."

        with (
            patch.object(api, "tavily_search", fake_search),
            patch.object(api, "groq_completion", fake_groq),
            patch.object(api, "gemini_completion", fake_gemini),
            TestClient(api.app) as client,
        ):
            signup = client.post("/api/auth/signup", json={
                "email": "smoke@example.org",
                "password": "long-enough-smoke-pass",
            })
            self.assertEqual(signup.status_code, 200, signup.text)
            client.headers["X-CSRF-Token"] = signup.headers["X-CSRF-Token"]

            response = client.post("/api/debate", json={
                "topic": "Should I leave my current job?",
                "criteria": ["Budget", "budget", "Time"],
                "options": ["Keep current role", "Join startup"],
                "context": "PRIVATE_CONTEXT_SHOULD_NOT_REACH_SEARCH",
            })
            self.assertEqual(response.status_code, 200, response.text)
            result = response.json()
            self.assertNotIn("PRIVATE_CONTEXT_SHOULD_NOT_REACH_SEARCH", observed["queries"][0])
            self.assertNotIn("Research angles", observed["queries"][0])
            self.assertEqual(len(result["scorecard"]), 4)
            self.assertEqual(result["weighted_totals"], [
                {
                    "option": "Keep current role",
                    "weighted_score": 4.0,
                    "scored_criteria": 1,
                    "total_criteria": 2,
                },
                {
                    "option": "Join startup",
                    "weighted_score": 2.0,
                    "scored_criteria": 1,
                    "total_criteria": 2,
                },
            ])
            missing_scores = {
                (row["option"], row["criterion"])
                for row in result["scorecard"]
                if row["score"] is None
            }
            self.assertEqual(missing_scores, {
                ("Keep current role", "Time"),
                ("Join startup", "Time"),
            })
            self.assertEqual(result["confidence"], "Low")
            self.assertIn("OPTION-BY-CRITERION COMPARISON", observed["judge_prompt"])
            self.assertEqual(len(result["comparison_options"]), 2)
            saved = client.get("/api/decisions")
            self.assertEqual(saved.status_code, 200, saved.text)
            self.assertEqual(saved.json()["total"], 1)
            self.assertEqual(saved.json()["outcomes"], 0)
            self.assertEqual(
                saved.json()["decisions"][0]["weighted_totals"],
                result["weighted_totals"],
            )
            user_id = client.get("/api/auth/me").json()["user"]["id"]
            with api.connect_db() as db:
                db.execute(
                    """INSERT INTO decisions(
                        user_id, topic, criteria_json, pro_case, con_case, verdict,
                        sources_json, created_at
                    ) VALUES (?, 'Second saved decision', '[]', '', '', '', '[]', ?)""",
                    (user_id, int(time.time()) + 1),
                )
            first_page = client.get("/api/decisions?limit=1&offset=0").json()
            second_page = client.get("/api/decisions?limit=1&offset=1").json()
            self.assertEqual(first_page["total"], 2)
            self.assertEqual(len(first_page["decisions"]), 1)
            self.assertEqual(len(second_page["decisions"]), 1)
            self.assertNotEqual(
                first_page["decisions"][0]["id"],
                second_page["decisions"][0]["id"],
            )

            blank_topic = client.post("/api/debate", json={
                "topic": " " * 40,
                "criteria": ["Budget"],
            })
            self.assertEqual(blank_topic.status_code, 422)

            health = client.get("/api/health")
            self.assertEqual(health.status_code, 200)
            self.assertTrue(health.json()["database"])
            self.assertEqual(health.json()["options"]["maximum"], 5)
            version = client.get("/api/version")
            self.assertEqual(version.status_code, 200)
            self.assertEqual(version.json()["options"]["maximum"], 5)
            self.assertTrue(version.json()["history"]["pagination"])
            with patch.dict(os.environ, {"GROQ_API_KEY": ""}):
                degraded_health = client.get("/api/health")
                self.assertEqual(degraded_health.status_code, 503)
                self.assertEqual(degraded_health.json()["status"], "degraded")

        direct_request = Request({
            "type": "http",
            "headers": [(b"x-forwarded-for", b"203.0.113.77")],
            "client": ("198.51.100.12", 1234),
            "server": ("test", 80),
            "method": "GET",
            "path": "/",
        })
        self.assertEqual(api.request_ip(direct_request), "198.51.100.12")

        os.environ["TRUSTED_PROXY_CIDRS"] = "10.0.0.0/8"
        trusted_request = Request({
            "type": "http",
            "headers": [(b"x-forwarded-for", b"203.0.113.77, 10.0.0.8")],
            "client": ("10.0.0.9", 1234),
            "server": ("test", 80),
            "method": "GET",
            "path": "/",
        })
        self.assertEqual(api.request_ip(trusted_request), "203.0.113.77")

    def test_frame_endpoint_returns_sanitized_suggestions(self):
        async def fake_groq(_client, _system, _prompt, json_mode=False):
            self.assertTrue(json_mode)
            return json.dumps({
                "decision_frame": "Choose between two paths.",
                "critical_unknowns": ["Budget ceiling", "Budget ceiling", "  "],
                "research_angles": ["Local cost of living"],
                "suggested_options": [
                    "Move to the new city",
                    "move to the new city",
                    "Stay and renegotiate",
                    "Wait six months and revisit",
                    "Option five",
                    "Option six",
                ],
            })

        with (
            patch.object(api, "groq_completion", fake_groq),
            TestClient(api.app) as client,
        ):
            signup = client.post("/api/auth/signup", json={
                "email": "frame@example.org",
                "password": "long-enough-frame-pass",
            })
            self.assertEqual(signup.status_code, 200, signup.text)
            client.headers["X-CSRF-Token"] = signup.headers["X-CSRF-Token"]
            response = client.post("/api/frame", json={
                "topic": "Should I relocate for a new job?",
                "criteria": ["Cost", "Growth"],
            })

        self.assertEqual(response.status_code, 200, response.text)
        result = response.json()
        self.assertEqual(result["decision_frame"], "Choose between two paths.")
        self.assertEqual(result["critical_unknowns"], ["Budget ceiling"])
        self.assertEqual(
            result["suggested_options"],
            [
                "Move to the new city",
                "Stay and renegotiate",
                "Wait six months and revisit",
                "Option five",
                "Option six",
            ],
        )

    def test_failed_frame_call_refunds_quota(self):
        async def fail_groq(*_args, **_kwargs):
            raise RuntimeError("provider down")

        with (
            patch.object(api, "groq_completion", fail_groq),
            TestClient(api.app) as client,
        ):
            signup = client.post("/api/auth/signup", json={
                "email": "frame-refund@example.org",
                "password": "long-enough-frame-pass",
            })
            self.assertEqual(signup.status_code, 200, signup.text)
            client.headers["X-CSRF-Token"] = signup.headers["X-CSRF-Token"]
            before = client.get("/api/quota").json()["quotas"]["decision-framing"]["used"]
            response = client.post("/api/frame", json={
                "topic": "Should I relocate for a new job?",
            })
            after = client.get("/api/quota").json()["quotas"]["decision-framing"]["used"]

        self.assertEqual(response.status_code, 502)
        self.assertEqual(after, before)

    def test_learning_review_passes_records_as_prompt_not_image(self):
        observed = {}

        async def fake_gemini(_client, prompt, image=None, _system_prompt=None):
            observed["prompt"] = prompt
            observed["image"] = image
            return "Patterns\nA reported pattern."

        with TestClient(api.app) as client:
            signup = client.post("/api/auth/signup", json={
                "email": "learning-review@example.org",
                "password": "long-enough-learning-pass",
            })
            self.assertEqual(signup.status_code, 200, signup.text)
            client.headers["X-CSRF-Token"] = signup.headers["X-CSRF-Token"]
            with api.connect_db() as db:
                user_id = db.execute(
                    "SELECT id FROM users WHERE email = ?",
                    ("learning-review@example.org",),
                ).fetchone()["id"]
                for index in range(2):
                    db.execute(
                        """INSERT INTO decisions(
                            user_id, topic, criteria_json, pro_case, con_case,
                            verdict, sources_json, outcome_json, created_at
                        ) VALUES (?, ?, '[]', '', '', ?, '[]', ?, ?)""",
                        (
                            user_id,
                            f"Learning review decision {index}",
                            "Recommendation",
                            json.dumps({
                                "choice": f"Option {index}",
                                "notes": f"Outcome note {index}",
                            }),
                            index,
                        ),
                    )

            with patch.object(api, "gemini_completion", fake_gemini):
                response = client.post("/api/decisions/learning-review")

        self.assertEqual(response.status_code, 200, response.text)
        self.assertIsNone(observed["image"])
        self.assertIn("USER-REPORTED DECISION RECORDS", observed["prompt"])
        self.assertIn("Learning review decision 0", observed["prompt"])

    def test_csrf_is_required_for_writes_and_tied_to_each_session(self):
        with (
            tempfile.TemporaryDirectory() as directory,
            patch.object(api, "DB_PATH", str(Path(directory) / "csrf.db")),
            TestClient(api.app) as client,
        ):
            api.initialize_db()
            credentials = {"email": "csrf@example.org", "password": "test-only-password"}
            self.assertEqual(client.delete("/api/me").status_code, 401)
            signup = client.post("/api/auth/signup", json=credentials)
            token = signup.headers["X-CSRF-Token"]
            self.assertNotEqual(token, client.cookies[api.SESSION_COOKIE])
            current = client.get("/api/auth/me")
            self.assertEqual(current.headers["X-CSRF-Token"], token)
            self.assertEqual(current.headers["Cache-Control"], "no-store")
            self.assertEqual(client.delete("/api/me").status_code, 403)
            self.assertEqual(client.post("/api/auth/logout").status_code, 403)
            self.assertEqual(client.patch("/api/decisions/1/revisit", json={}).status_code, 403)
            self.assertEqual(client.post("/api/documents/parse", files={
                "file": ("note.txt", b"test", "text/plain"),
            }).status_code, 403)
            self.assertEqual(client.delete("/api/decisions", headers={
                "X-CSRF-Token": "incorrect",
            }).status_code, 403)
            self.assertEqual(client.get("/api/auth/me").json()["user"]["email"], credentials["email"])
            login = client.post("/api/auth/login", json=credentials)
            rotated = login.headers["X-CSRF-Token"]
            self.assertNotEqual(rotated, token)
            self.assertEqual(client.delete("/api/me", headers={"X-CSRF-Token": token}).status_code, 403)
            valid = {"X-CSRF-Token": rotated}
            self.assertEqual(client.delete("/api/decisions", headers=valid).status_code, 200)
            self.assertEqual(client.post("/api/auth/logout", headers=valid).status_code, 200)
            self.assertNotIn("X-CSRF-Token", client.get("/api/auth/me").headers)

    def test_weighted_totals_use_priority_weights_and_report_coverage(self):
        totals = api.calculate_weighted_totals(
            ["Option A"],
            ["Cost", "Growth", "Risk"],
            {"Cost": 3, "Growth": 1, "Risk": 2},
            [
                {"option": "Option A", "criterion": "Cost", "score": 5},
                {"option": "Option A", "criterion": "Growth", "score": 1},
                {"option": "Option A", "criterion": "Risk", "score": None},
            ],
        )
        self.assertEqual(totals, [{
            "option": "Option A",
            "weighted_score": 4.0,
            "scored_criteria": 2,
            "total_criteria": 3,
        }])


if __name__ == "__main__":
    unittest.main()
