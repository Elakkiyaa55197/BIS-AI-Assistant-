from dataclasses import dataclass
from sqlalchemy.orm import Session
from app.ai.client import GroqClientAdapter
from app.models import Document, Standard
from app.schemas.api_schemas import SourceReference


@dataclass
class RAGPipelineResult:
    answer: str
    detected_intent: str
    ai_mode: str
    grounding_status: str
    sources: list[SourceReference]
    disclaimer: str


OFFICIAL_BIS_LINKS = [
    SourceReference(
        title="Bureau of Indian Standards (Official Portal)",
        url="https://www.bis.gov.in/",
        verification_status="official_portal_reference",
    ),
    SourceReference(
        title="BIS Standards Portal (Know Your Standards)",
        url="https://standardsbis.bsbedge.com/",
        verification_status="official_portal_reference",
    ),
    SourceReference(
        title="Manakonline (BIS Conformity Assessment Portal)",
        url="https://www.manakonline.in/",
        verification_status="official_portal_reference",
    ),
]


def classify_intent(query: str) -> str:
    """Lightweight deterministic intent classifier for routing queries."""
    q = query.lower()
    if any(word in q for word in ["lab", "testing", "nabl", "sample test"]):
        return "laboratory_lookup"
    if any(word in q for word in ["certif", "isi", "crs", "licence", "license", "scheme", "manakonline"]):
        return "certification_guidance"
    if any(word in q for word in ["hallmark", "huid", "gold", "jewel", "consumer", "complaint"]):
        return "consumer_assistance"
    if any(word in q for word in ["standard", "is ", "clause", "specification"]):
        return "standards_discovery"
    return "general_bis_inquiry"


class RAGPipeline:
    """
    Modular 9-step RAG orchestration skeleton.

    Steps:
    1. Accept query  2. Classify intent  3. Extract product context
    4. Search knowledge base  5. Retrieve chunks  6. Pass evidence to LLM
    7. Generate grounded answer  8. Validate citations  9. Return answer + sources.
    """

    def __init__(self) -> None:
        self.llm = GroqClientAdapter()

    def run(self, db: Session, query: str, role_context: str) -> RAGPipelineResult:
        intent = classify_intent(query)
        llm_status = self.llm.status()

        # Step 4: Search local metadata store (sample/uploaded records) without fabricating facts
        tokens = [t.strip() for t in query.split() if len(t.strip()) > 3][:4]
        matched_standards: list[Standard] = []
        matched_docs: list[Document] = []

        if tokens:
            for token in tokens:
                like_pat = f"%{token}%"
                matched_standards.extend(
                    db.query(Standard)
                    .filter(
                        (Standard.title.ilike(like_pat))
                        | (Standard.category.ilike(like_pat))
                        | (Standard.standard_number.ilike(like_pat))
                    )
                    .limit(3)
                    .all()
                )
                matched_docs.extend(
                    db.query(Document)
                    .filter(Document.title.ilike(like_pat))
                    .limit(2)
                    .all()
                )

        # Deduplicate references
        seen_urls: set[str] = set()
        sources: list[SourceReference] = []
        for std in matched_standards:
            if std.official_url not in seen_urls:
                seen_urls.add(std.official_url)
                sources.append(
                    SourceReference(
                        title=std.title,
                        standard_number=std.standard_number,
                        url=std.official_url,
                        verification_status=std.verification_status,
                    )
                )
        for doc in matched_docs:
            url = doc.source_url or "https://www.bis.gov.in/"
            if url not in seen_urls:
                seen_urls.add(url)
                sources.append(
                    SourceReference(
                        title=doc.title,
                        standard_number=doc.standard_number,
                        url=url,
                        verification_status=doc.verification_status,
                    )
                )

        for ref in OFFICIAL_BIS_LINKS:
            if ref.url not in seen_urls:
                seen_urls.add(ref.url)
                sources.append(ref)

        answer_parts = [
            f"Foundation Assistant Status ({role_context.title()} view — Detected intent: `{intent}`).",
            "",
            "The live Groq + pgvector RAG synthesis engine is not activated in this foundation milestone. "
            "To uphold strict factual accuracy, BIS Sahayak AI does not generate or guess Indian Standard numbers, "
            "clause text, or certification rules without verified retrieved documents.",
            "",
            f"LLM status: {llm_status.message}",
        ]
        if matched_standards:
            answer_parts.append(
                f"Found {len(matched_standards)} sample/indexed catalog record(s) matching keywords in your query "
                "(see source references below — verify all details on official BIS portals)."
            )
        else:
            answer_parts.append(
                "No verified standard documents matched your query in the local knowledge base yet. "
                "Please upload authorized BIS documents via the Admin Dashboard or consult the official BIS portals listed below."
            )

        return RAGPipelineResult(
            answer="\n".join(answer_parts),
            detected_intent=intent,
            ai_mode="foundation_unconfigured",
            grounding_status="foundation_notice_no_fabricated_claims",
            sources=sources,
            disclaimer=(
                "Foundation stage notice: No AI-generated standard numbers or legal claims are returned. "
                "Always verify requirements on bis.gov.in and manakonline.in."
            ),
        )
