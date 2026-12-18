from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import Standard
from app.schemas.api_schemas import (
    StandardClauseOut,
    StandardOut,
    StandardsSearchRequest,
    StandardsSearchResponse,
)

router = APIRouter(prefix="/standards", tags=["Indian Standards Explorer"])


def _to_standard_out(std: Standard) -> StandardOut:
    return StandardOut(
        id=std.id,
        standard_number=std.standard_number,
        title=std.title,
        category=std.category,
        description=std.description,
        edition=std.edition,
        publication_date=std.publication_date,
        amendment_info=std.amendment_info,
        status=std.status,
        verification_status=std.verification_status,
        official_url=std.official_url,
        is_sample_data=(std.status == "sample_demo"),
        clauses=[
            StandardClauseOut(
                id=c.id,
                clause_number=c.clause_number,
                clause_title=c.clause_title,
                content_summary=c.content_summary,
            )
            for c in std.clauses
        ],
    )


@router.post("/search", response_model=StandardsSearchResponse)
def search_standards(
    payload: StandardsSearchRequest,
    db: Session = Depends(get_db),
) -> StandardsSearchResponse:
    """Search and filter available Indian Standards records."""
    q = db.query(Standard)
    if payload.standard_number.strip():
        q = q.filter(Standard.standard_number.ilike(f"%{payload.standard_number.strip()}%"))
    if payload.category.strip():
        q = q.filter(Standard.category.ilike(f"%{payload.category.strip()}%"))
    if payload.status.strip():
        q = q.filter(Standard.status == payload.status.strip())
    if payload.query.strip():
        term = f"%{payload.query.strip()}%"
        q = q.filter(
            (Standard.title.ilike(term))
            | (Standard.description.ilike(term))
            | (Standard.standard_number.ilike(term))
            | (Standard.category.ilike(term))
        )

    rows = q.order_by(Standard.standard_number.asc()).limit(payload.limit).all()
    return StandardsSearchResponse(
        total=len(rows),
        data_notice=(
            "SAMPLE / DEMONSTRATION RECORDS: Entries tagged 'sample_demo' are placeholders. "
            "Verify real Indian Standards on standardsbis.bsbedge.com or bis.gov.in."
        ),
        items=[_to_standard_out(item) for item in rows],
    )


@router.get("/{standard_id}", response_model=StandardOut)
def get_standard_by_id(
    standard_id: str,
    db: Session = Depends(get_db),
) -> StandardOut:
    """Retrieve a specific standard record and its indexed clause summaries."""
    std = db.query(Standard).filter(Standard.id == standard_id).first()
    if not std:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Standard '{standard_id}' was not found.",
        )
    return _to_standard_out(std)
