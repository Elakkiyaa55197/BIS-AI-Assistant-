import logging
from sqlalchemy.orm import Session
from app.ai.client import GroqClientAdapter, GroqServiceError
from app.models import ChatMessage, Conversation, QueryHistory
from app.rag.pipeline import OFFICIAL_BIS_LINKS, classify_intent
from app.schemas.api_schemas import (
    ChatMessageOut,
    ChatResponse,
    ConversationDetailOut,
    ConversationSummaryOut,
)

logger = logging.getLogger("bis_sahayak.assistant_service")

MAX_HISTORY_MESSAGES = 10

ROLE_GUIDANCE_CONTEXT = {
    "industry": "The user is acting as an Industry / Manufacturer / MSME or startup seeking Indian Standards and certification workflow clarity.",
    "consumer": "The user is acting as a Consumer seeking clarity on ISI marks, Gold Hallmarking (HUID), product safety awareness, or BIS verification channels.",
    "administrator": "The user is acting as a BIS Sahayak Administrator reviewing standards workflows, document management, and compliance guidance.",
}


def build_demo_knowledge_system_prompt(role_context: str, detected_intent: str) -> str:
    """
    Construct the system prompt for AI Demo Knowledge Mode.

    Strict guardrails:
    - Do not claim access to official BIS document PDFs or a live RAG knowledge base.
    - Never invent or guess Indian Standard numbers, clause numbers, or statutory rules.
    - Clearly distinguish general procedural guidance from official BIS verification portals.
    """
    role_desc = ROLE_GUIDANCE_CONTEXT.get(role_context, ROLE_GUIDANCE_CONTEXT["consumer"])
    return (
        "You are BIS Sahayak AI, an intelligent assistant for Indian Standards and Bureau of Indian Standards (BIS) services.\n"
        f"Context: {role_desc} Detected query intent: {detected_intent}.\n\n"
        "OPERATING MODE: AI DEMO KNOWLEDGE MODE (NO LIVE RAG KNOWLEDGE BASE ATTACHED YET).\n"
        "Strict rules you MUST follow in every response:\n"
        "1. Do NOT claim that you have access to official BIS PDF documents, live BIS databases, or internal standards repositories.\n"
        "2. Do NOT invent, guess, or fabricate Indian Standard numbers (e.g., IS numbers), clause numbers, fee schedules, QCO notification numbers, or laboratory addresses.\n"
        "3. If the user asks for a specific Indian Standard number, mandatory QCO applicability, exact clause text, or current licence/lab verification, explicitly state that you cannot verify exact records in Demo Knowledge Mode and direct them to verify on official BIS portals (bis.gov.in, standardsbis.bsbedge.com, manakonline.in, crsbis.in, or the BIS Care app).\n"
        "4. Clearly separate your response into two clearly labelled sections using plain headings:\n"
        "   - 'General Guidance (AI Demo Knowledge Mode)': helpful high-level explanation of concepts or typical steps without fabricated specifics.\n"
        "   - 'Official BIS Verification Required': specific items the user must confirm on official BIS portals.\n"
        "5. Keep responses concise, structured, neutral, and accurate."
    )


class AIAssistantService:
    """Dedicated service coordinating Groq chat completions and conversation persistence."""

    def __init__(self, llm_client: GroqClientAdapter | None = None) -> None:
        self.llm = llm_client or GroqClientAdapter()

    def process_chat(
        self,
        db: Session,
        query: str,
        role_context: str,
        conversation_id: str | None = None,
    ) -> ChatResponse:
        cleaned_query = query.strip()
        detected_intent = classify_intent(cleaned_query)

        conversation: Conversation | None = None
        prior_messages: list[ChatMessage] = []
        created_new_conversation = False

        if conversation_id:
            conversation = (
                db.query(Conversation)
                .filter(Conversation.id == conversation_id)
                .first()
            )
            if not conversation:
                raise LookupError("Conversation not found.")
            prior_messages = (
                db.query(ChatMessage)
                .filter(ChatMessage.conversation_id == conversation.id)
                .order_by(ChatMessage.created_at.asc())
                .all()
            )
        else:
            conversation = Conversation(
                role_context=role_context,
                title=cleaned_query[:80],
            )
            db.add(conversation)
            db.flush()
            created_new_conversation = True

        # Assemble prompt messages with bounded conversation history
        llm_messages: list[dict[str, str]] = [
            {
                "role": "system",
                "content": build_demo_knowledge_system_prompt(role_context, detected_intent),
            }
        ]
        for msg in prior_messages[-MAX_HISTORY_MESSAGES:]:
            if msg.sender in {"user", "assistant"}:
                llm_messages.append({"role": msg.sender, "content": msg.content})
        llm_messages.append({"role": "user", "content": cleaned_query})

        try:
            completion = self.llm.generate_chat_completion(messages=llm_messages)
        except GroqServiceError as exc:
            # Roll back uncommitted conversation creation if the first turn failed
            if created_new_conversation:
                db.rollback()
            # Record failed query attempt for admin observability in a fresh transaction
            try:
                db.add(
                    QueryHistory(
                        role_context=role_context,
                        query_text=cleaned_query,
                        detected_intent=detected_intent,
                        response_status="ai_unavailable",
                    )
                )
                db.commit()
            except Exception:
                db.rollback()
            raise exc

        user_msg = ChatMessage(
            conversation_id=conversation.id,
            sender="user",
            content=cleaned_query,
            sources_json=[],
            grounding_status="user_input",
        )
        db.add(user_msg)

        sources = list(OFFICIAL_BIS_LINKS)
        assistant_msg = ChatMessage(
            conversation_id=conversation.id,
            sender="assistant",
            content=completion.content,
            sources_json=[src.model_dump() for src in sources],
            grounding_status="demo_knowledge_mode_unverified",
        )
        db.add(assistant_msg)

        db.add(
            QueryHistory(
                role_context=role_context,
                query_text=cleaned_query,
                detected_intent=detected_intent,
                response_status="demo_knowledge_mode",
            )
        )
        db.commit()
        db.refresh(assistant_msg)

        logger.info(
            "Processed chat message conversation=%s intent=%s model=%s tokens=%s",
            conversation.id,
            detected_intent,
            completion.model,
            completion.usage.get("total_tokens", 0),
        )

        return ChatResponse(
            conversation_id=conversation.id,
            message_id=assistant_msg.id,
            answer=completion.content,
            detected_intent=detected_intent,
            ai_mode="demo_knowledge_mode",
            model_used=completion.model,
            guidance_classification="general_guidance_demo_knowledge",
            grounding_status="demo_knowledge_mode_unverified",
            sources=sources,
            disclaimer=(
                "AI Demo Knowledge Mode: This response is general AI guidance generated via Groq "
                "and is NOT retrieved from an official BIS RAG document repository. Always verify "
                "exact Indian Standards, clauses, and procedures on official BIS portals."
            ),
        )

    def list_conversations(
        self,
        db: Session,
        role_context: str | None = None,
        limit: int = 20,
    ) -> list[ConversationSummaryOut]:
        query = db.query(Conversation)
        if role_context:
            query = query.filter(Conversation.role_context == role_context)
        conversations = (
            query.order_by(Conversation.updated_at.desc(), Conversation.created_at.desc())
            .limit(limit)
            .all()
        )
        results: list[ConversationSummaryOut] = []
        for conv in conversations:
            msg_count = (
                db.query(ChatMessage)
                .filter(ChatMessage.conversation_id == conv.id)
                .count()
            )
            results.append(
                ConversationSummaryOut(
                    id=conv.id,
                    title=conv.title,
                    role_context=conv.role_context,
                    message_count=msg_count,
                    created_at=conv.created_at.isoformat() if conv.created_at else "",
                    updated_at=conv.updated_at.isoformat() if conv.updated_at else "",
                )
            )
        return results

    def get_conversation_detail(self, db: Session, conversation_id: str) -> ConversationDetailOut:
        conv = db.query(Conversation).filter(Conversation.id == conversation_id).first()
        if not conv:
            raise LookupError("Conversation not found.")
        msgs = (
            db.query(ChatMessage)
            .filter(ChatMessage.conversation_id == conv.id)
            .order_by(ChatMessage.created_at.asc())
            .all()
        )
        return ConversationDetailOut(
            id=conv.id,
            title=conv.title,
            role_context=conv.role_context,
            created_at=conv.created_at.isoformat() if conv.created_at else "",
            messages=[
                ChatMessageOut(
                    id=m.id,
                    sender=m.sender,
                    content=m.content,
                    grounding_status=m.grounding_status,
                    sources=m.sources_json or [],
                    created_at=m.created_at.isoformat() if m.created_at else "",
                )
                for m in msgs
            ],
        )

    def delete_conversation(self, db: Session, conversation_id: str) -> None:
        conv = db.query(Conversation).filter(Conversation.id == conversation_id).first()
        if not conv:
            raise LookupError("Conversation not found.")
        db.delete(conv)
        db.commit()
