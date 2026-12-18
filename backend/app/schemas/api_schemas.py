from typing import Any, Literal
from pydantic import BaseModel, Field


class SourceReference(BaseModel):
    title: str
    standard_number: str | None = None
    clause_number: str | None = None
    url: str
    verification_status: str = "official_portal_reference"


class ChatRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=2000)
    conversation_id: str | None = None
    role_context: Literal["industry", "consumer", "administrator"] = "consumer"


class ChatResponse(BaseModel):
    conversation_id: str
    message_id: str
    answer: str
    detected_intent: str
    ai_mode: Literal["demo_knowledge_mode", "rag_grounded", "foundation_unconfigured"] = (
        "demo_knowledge_mode"
    )
    model_used: str | None = None
    guidance_classification: str = "general_guidance_demo_knowledge"
    grounding_status: str
    sources: list[SourceReference] = Field(default_factory=list)
    disclaimer: str


class ChatMessageOut(BaseModel):
    id: str
    sender: str
    content: str
    grounding_status: str
    sources: list[SourceReference] = Field(default_factory=list)
    created_at: str


class ConversationSummaryOut(BaseModel):
    id: str
    title: str
    role_context: str
    message_count: int
    created_at: str
    updated_at: str


class ConversationDetailOut(BaseModel):
    id: str
    title: str
    role_context: str
    created_at: str
    messages: list[ChatMessageOut]


class StandardsSearchRequest(BaseModel):
    query: str = ""
    standard_number: str = ""
    category: str = ""
    status: str = ""
    limit: int = Field(default=25, ge=1, le=100)


class StandardClauseOut(BaseModel):
    id: str
    clause_number: str
    clause_title: str
    content_summary: str


class StandardOut(BaseModel):
    id: str
    standard_number: str
    title: str
    category: str
    description: str
    edition: str | None = None
    publication_date: str | None = None
    amendment_info: str | None = None
    status: str
    verification_status: str
    official_url: str
    is_sample_data: bool = True
    clauses: list[StandardClauseOut] = Field(default_factory=list)


class StandardsSearchResponse(BaseModel):
    total: int
    data_notice: str
    items: list[StandardOut]


class CertificationGuideRequest(BaseModel):
    product_name: str = Field(..., min_length=2, max_length=200)
    product_category: str = Field(..., min_length=2, max_length=128)
    intended_application: str = Field(..., min_length=2, max_length=500)
    manufacturer_type: Literal["msme", "large_industry", "startup", "importer"] = "msme"
    attributes: list[str] = Field(default_factory=list)


class GuidanceSection(BaseModel):
    label: str
    classification: Literal["mandatory_check_required", "general_guidance"]
    details: list[str]


class CertificationGuideResponse(BaseModel):
    product_name: str
    product_category: str
    is_preliminary_guidance: bool = True
    potentially_applicable_standards: list[StandardOut]
    relevant_scheme_summary: str
    documentation_requirements: GuidanceSection
    testing_guidance: GuidanceSection
    official_application_links: list[SourceReference]
    items_requiring_verification: list[str]


class LaboratoryOut(BaseModel):
    id: str
    name: str
    address: str
    city: str
    state: str
    product_category: str
    testing_capabilities: str
    contact_email: str | None = None
    contact_phone: str | None = None
    official_source: str
    last_verified_date: str | None = None
    verification_status: str


class LaboratoriesResponse(BaseModel):
    total: int
    data_notice: str
    items: list[LaboratoryOut]


class ConsumerAssistRequest(BaseModel):
    topic: Literal[
        "bis_marks",
        "isi_mark",
        "hallmarking",
        "quality_awareness",
        "complaints",
        "verification_procedures",
    ]
    question: str | None = Field(default=None, max_length=1000)


class ConsumerAssistResponse(BaseModel):
    topic: str
    title: str
    guidance_points: list[str]
    verification_steps: list[str]
    important_limitation: str
    official_links: list[SourceReference]


class DocumentOut(BaseModel):
    id: str
    title: str
    standard_number: str | None = None
    edition: str | None = None
    publication_date: str | None = None
    amendment_info: str | None = None
    source_url: str | None = None
    file_name: str
    file_size_bytes: int
    mime_type: str | None = None
    ingestion_status: str
    verification_status: str
    created_at: str


class DocumentsListResponse(BaseModel):
    total: int
    items: list[DocumentOut]


class ReportGenerateRequest(BaseModel):
    report_type: Literal["compliance_checklist", "standards_summary", "query_audit"]
    title: str = Field(..., min_length=3, max_length=200)
    parameters: dict[str, Any] = Field(default_factory=dict)


class ReportGenerateResponse(BaseModel):
    report_id: str
    report_type: str
    title: str
    generated_at: str
    status: str
    sections: list[dict[str, Any]]
    disclaimer: str


class DashboardSummaryResponse(BaseModel):
    role: str
    metrics: dict[str, int]
    recent_queries: list[dict[str, Any]]
    official_resources: list[SourceReference]
    system_status: dict[str, Any]
