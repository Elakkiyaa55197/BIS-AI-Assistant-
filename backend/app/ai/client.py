from dataclasses import dataclass
import logging
from typing import Any
from groq import (
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    AuthenticationError,
    Groq,
    RateLimitError,
)
from app.core.config import get_settings

logger = logging.getLogger("bis_sahayak.ai")


class GroqServiceError(Exception):
    """Base exception for Groq integration failures."""


class GroqNotConfiguredError(GroqServiceError):
    """Raised when GROQ_API_KEY is missing from backend environment variables."""


class GroqUpstreamError(GroqServiceError):
    """Raised when Groq API returns an error or cannot be reached."""


@dataclass
class LLMStatus:
    provider: str
    model: str
    configured: bool
    mode: str
    message: str


@dataclass
class ChatCompletionResult:
    content: str
    model: str
    usage: dict[str, int]


class GroqClientAdapter:
    """
    Adapter for Groq Chat Completions API (Llama 3.3 70B).

    Reads GROQ_API_KEY exclusively from backend environment settings.
    """

    def __init__(self) -> None:
        self.settings = get_settings()

    def status(self) -> LLMStatus:
        if self.settings.ai_configured:
            return LLMStatus(
                provider="Groq",
                model=self.settings.groq_model,
                configured=True,
                mode="demo_knowledge_mode",
                message=(
                    f"Groq API configured ({self.settings.groq_model}) in AI Demo Knowledge Mode "
                    "(general guidance only; RAG knowledge base not yet connected)."
                ),
            )
        return LLMStatus(
            provider="Groq",
            model=self.settings.groq_model,
            configured=False,
            mode="foundation_unconfigured",
            message=(
                "GROQ_API_KEY is not configured in backend environment variables. "
                "Set GROQ_API_KEY in backend/.env to enable live AI BIS Assistant responses."
            ),
        )

    def generate_chat_completion(
        self,
        messages: list[dict[str, str]],
        temperature: float = 0.2,
        max_tokens: int | None = None,
    ) -> ChatCompletionResult:
        if not self.settings.ai_configured:
            raise GroqNotConfiguredError(
                "AI service unavailable: GROQ_API_KEY is not configured on the backend server."
            )

        client = Groq(
            api_key=self.settings.groq_api_key.strip(),
            timeout=float(self.settings.groq_timeout_seconds),
        )
        try:
            completion: Any = client.chat.completions.create(
                model=self.settings.groq_model,
                messages=messages,  # type: ignore[arg-type]
                temperature=temperature,
                max_tokens=max_tokens or self.settings.groq_max_tokens,
            )
        except AuthenticationError as exc:
            logger.error("Groq authentication failed: invalid API key.")
            raise GroqUpstreamError(
                "AI service authentication failed. Please verify GROQ_API_KEY on the backend."
            ) from exc
        except RateLimitError as exc:
            logger.warning("Groq rate limit exceeded.")
            raise GroqUpstreamError(
                "AI service is temporarily rate-limited by Groq. Please retry shortly."
            ) from exc
        except (APITimeoutError, APIConnectionError) as exc:
            logger.warning("Groq connection/timeout error: %s", exc)
            raise GroqUpstreamError(
                "Unable to reach Groq API right now. Please check network connectivity and try again."
            ) from exc
        except APIStatusError as exc:
            logger.error("Groq API returned status %s", exc.status_code)
            raise GroqUpstreamError(
                f"Groq API returned an upstream error (HTTP {exc.status_code})."
            ) from exc
        except Exception as exc:
            logger.exception("Unexpected Groq client error")
            raise GroqUpstreamError("Unexpected error communicating with the AI service.") from exc

        choices = getattr(completion, "choices", None) or []
        if not choices or not getattr(choices[0].message, "content", None):
            raise GroqUpstreamError("Groq API returned an empty completion response.")

        content = choices[0].message.content.strip()
        usage_obj = getattr(completion, "usage", None)
        usage = {
            "prompt_tokens": int(getattr(usage_obj, "prompt_tokens", 0) or 0),
            "completion_tokens": int(getattr(usage_obj, "completion_tokens", 0) or 0),
            "total_tokens": int(getattr(usage_obj, "total_tokens", 0) or 0),
        }
        return ChatCompletionResult(
            content=content,
            model=getattr(completion, "model", self.settings.groq_model),
            usage=usage,
        )
