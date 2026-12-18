from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import Document, Laboratory, QueryHistory, Standard
from app.schemas.api_schemas import ReportGenerateRequest, ReportGenerateResponse

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.post("/generate", response_model=ReportGenerateResponse)
def generate_report(
    payload: ReportGenerateRequest,
    db: Session = Depends(get_db),
) -> ReportGenerateResponse:
    """Generate structured summary reports from current verified/sample records."""
    now = datetime.now(timezone.utc).isoformat()
    report_id = str(uuid.uuid4())

    if payload.report_type == "compliance_checklist":
        sections = [
            {
                "heading": "Target Product Context",
                "items": [f"{k}: {v}" for k, v in payload.parameters.items()] or ["General product review"],
            },
            {
                "heading": "Mandatory Verification Steps",
                "items": [
                    "Verify applicability under Quality Control Orders (QCO) via bis.gov.in.",
                    "Confirm current Indian Standard edition and amendments on standardsbis.bsbedge.com.",
                    "Confirm BIS-recognized laboratory accreditation before submitting samples.",
                ],
            },
        ]
    elif payload.report_type == "standards_summary":
        standards = db.query(Standard).limit(10).all()
        sections = [
            {
                "heading": "Catalog Snapshot",
                "items": [
                    f"{s.standard_number} — {s.title} [{s.verification_status}]"
                    for s in standards
                ],
            }
        ]
    else:
        queries = db.query(QueryHistory).order_by(QueryHistory.created_at.desc()).limit(10).all()
        sections = [
            {
                "heading": "System Inventory",
                "items": [
                    f"Documents registered: {db.query(Document).count()}",
                    f"Laboratories in directory: {db.query(Laboratory).count()}",
                    f"Recent queries logged: {len(queries)}",
                ],
            },
            {
                "heading": "Latest Query Logs",
                "items": [
                    f"[{q.role_context}] {q.query_text} ({q.response_status})"
                    for q in queries
                ]
                or ["No queries logged yet."],
            },
        ]

    return ReportGenerateResponse(
        report_id=report_id,
        report_type=payload.report_type,
        title=payload.title,
        generated_at=now,
        status="generated",
        sections=sections,
        disclaimer=(
            "Generated from current database records (including sample_demo placeholders where indicated). "
            "Verify all statutory details against official BIS notifications."
        ),
    )
