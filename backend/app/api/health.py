from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.ai.client import GroqClientAdapter
from app.core.config import get_settings
from app.database.session import get_db
from app.models import Document, Laboratory, QueryHistory, Standard
from app.rag.pipeline import OFFICIAL_BIS_LINKS
from app.schemas.api_schemas import DashboardSummaryResponse

router = APIRouter(tags=["System & Dashboard"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict:
    """Verify API and database connectivity."""
    settings = get_settings()
    standards_count = db.query(Standard).count()
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.app_env,
        "database_connected": True,
        "standards_records": standards_count,
        "ai_configured": settings.ai_configured,
    }


@router.get("/api/dashboard/summary", response_model=DashboardSummaryResponse)
def dashboard_summary(
    role: str = Query(default="industry"),
    db: Session = Depends(get_db),
) -> DashboardSummaryResponse:
    """Return role-aware dashboard metrics, recent queries, and official BIS links."""
    llm_status = GroqClientAdapter().status()
    recent = (
        db.query(QueryHistory)
        .order_by(QueryHistory.created_at.desc())
        .limit(6)
        .all()
    )

    return DashboardSummaryResponse(
        role=role,
        metrics={
            "standards_catalog": db.query(Standard).count(),
            "recognized_labs": db.query(Laboratory).count(),
            "indexed_documents": db.query(Document).count(),
            "recent_queries_count": db.query(QueryHistory).count(),
        },
        recent_queries=[
            {
                "id": item.id,
                "query_text": item.query_text,
                "detected_intent": item.detected_intent,
                "role_context": item.role_context,
                "response_status": item.response_status,
                "created_at": item.created_at.isoformat() if item.created_at else "",
            }
            for item in recent
        ],
        official_resources=OFFICIAL_BIS_LINKS,
        system_status={
            "ai_provider": llm_status.provider,
            "ai_model": llm_status.model,
            "ai_configured": llm_status.configured,
            "ai_mode": llm_status.mode,
            "ai_message": llm_status.message,
            "data_mode": "sample_demo_foundation",
        },
    )
