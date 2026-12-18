from unittest.mock import patch
from fastapi.testclient import TestClient
from app.ai.client import ChatCompletionResult, GroqUpstreamError
from app.core.config import get_settings
from app.main import app


def test_health_and_core_endpoints() -> None:
    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        standards = client.post("/api/standards/search", json={"query": ""})
        assert standards.status_code == 200
        assert standards.json()["total"] >= 1

        labs = client.get("/api/laboratories")
        assert labs.status_code == 200
        assert labs.json()["total"] >= 1

        # Upload without administrator role must fail with 403
        denied = client.post(
            "/api/documents/upload",
            headers={"X-User-Role": "consumer"},
            data={"title": "Test Doc"},
            files={"file": ("test.txt", b"hello", "text/plain")},
        )
        assert denied.status_code == 403


def test_chat_returns_503_when_groq_unconfigured() -> None:
    get_settings.cache_clear()
    with patch.object(get_settings(), "groq_api_key", ""):
        with TestClient(app) as client:
            resp = client.post(
                "/api/chat",
                json={"query": "How do I verify an ISI mark?", "role_context": "consumer"},
            )
            assert resp.status_code == 503
            assert "GROQ_API_KEY" in resp.json()["detail"]


def test_chat_returns_503_when_groq_upstream_fails() -> None:
    with patch(
        "app.ai.client.GroqClientAdapter.generate_chat_completion",
        side_effect=GroqUpstreamError("Groq API unavailable"),
    ):
        with TestClient(app) as client:
            resp = client.post(
                "/api/chat",
                json={"query": "Explain BIS certification overview", "role_context": "industry"},
            )
            assert resp.status_code == 503
            assert "Groq API unavailable" in resp.json()["detail"]


def test_chat_conversation_flow_and_history() -> None:
    fake_completion = ChatCompletionResult(
        content=(
            "General Guidance (AI Demo Knowledge Mode):\n"
            "Consumers can check the CM/L number printed alongside an ISI mark.\n\n"
            "Official BIS Verification Required:\n"
            "Verify live licence validity via the BIS Care app or bis.gov.in."
        ),
        model="llama-3.3-70b-versatile",
        usage={"prompt_tokens": 50, "completion_tokens": 40, "total_tokens": 90},
    )

    with patch(
        "app.ai.client.GroqClientAdapter.generate_chat_completion",
        return_value=fake_completion,
    ) as mock_llm:
        with TestClient(app) as client:
            first = client.post(
                "/api/chat",
                json={"query": "How do I check an ISI mark?", "role_context": "consumer"},
            )
            assert first.status_code == 200
            data = first.json()
            assert data["ai_mode"] == "demo_knowledge_mode"
            assert data["model_used"] == "llama-3.3-70b-versatile"
            assert data["guidance_classification"] == "general_guidance_demo_knowledge"
            assert len(data["sources"]) >= 1
            conv_id = data["conversation_id"]

            # Follow-up turn passes prior history
            second = client.post(
                "/api/chat",
                json={
                    "query": "Where do I report misuse?",
                    "conversation_id": conv_id,
                    "role_context": "consumer",
                },
            )
            assert second.status_code == 200
            called_messages = mock_llm.call_args.kwargs["messages"]
            assert any(m["role"] == "assistant" for m in called_messages)

            convs = client.get("/api/chat/conversations?role_context=consumer")
            assert convs.status_code == 200
            assert any(c["id"] == conv_id for c in convs.json())

            detail = client.get(f"/api/chat/conversations/{conv_id}")
            assert detail.status_code == 200
            assert len(detail.json()["messages"]) == 4

            deleted = client.delete(f"/api/chat/conversations/{conv_id}")
            assert deleted.status_code == 204
