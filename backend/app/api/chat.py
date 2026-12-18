from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.ai.client import GroqNotConfiguredError, GroqUpstreamError
from app.core.security import get_current_user_context
from app.database.session import get_db
from app.schemas.api_schemas import (
    ChatRequest,
    ChatResponse,
    ConversationDetailOut,
    ConversationSummaryOut,
)
from app.services.ai_assistant_service import AIAssistantService

router = APIRouter(prefix="/chat", tags=["AI BIS Assistant"])
_assistant_service = AIAssistantService()


@router.post("", response_model=ChatResponse)
def post_chat(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    user_ctx: dict[str, str] = Depends(get_current_user_context),
) -> ChatResponse:
    """Process a conversational BIS query using Groq AI Demo Knowledge Mode."""
    role = payload.role_context or user_ctx["role"]
    try:
        return _assistant_service.process_chat(
            db=db,
            query=payload.query,
            role_context=role,
            conversation_id=payload.conversation_id,
        )
    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except (GroqNotConfiguredError, GroqUpstreamError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc


@router.get("/conversations", response_model=list[ConversationSummaryOut])
def list_conversations(
    role_context: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=50),
    db: Session = Depends(get_db),
) -> list[ConversationSummaryOut]:
    """List recent assistant conversations for history browsing."""
    return _assistant_service.list_conversations(
        db=db,
        role_context=role_context,
        limit=limit,
    )


@router.get("/conversations/{conversation_id}", response_model=ConversationDetailOut)
def get_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
) -> ConversationDetailOut:
    """Fetch full message history for a specific conversation."""
    try:
        return _assistant_service.get_conversation_detail(db=db, conversation_id=conversation_id)
    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
) -> None:
    """Delete a stored conversation and its messages."""
    try:
        _assistant_service.delete_conversation(db=db, conversation_id=conversation_id)
    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
