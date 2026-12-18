from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import Laboratory
from app.schemas.api_schemas import LaboratoriesResponse, LaboratoryOut

router = APIRouter(prefix="/laboratories", tags=["Testing Laboratory Finder"])


@router.get("", response_model=LaboratoriesResponse)
def list_laboratories(
    location: str = Query(default="", description="Filter by city or state"),
    category: str = Query(default="", description="Filter by product category"),
    requirement: str = Query(default="", description="Filter by testing requirement keyword"),
    db: Session = Depends(get_db),
) -> LaboratoriesResponse:
    """Search testing laboratories by location, product category, and testing requirement."""
    q = db.query(Laboratory)
    if location.strip():
        loc = f"%{location.strip()}%"
        q = q.filter((Laboratory.city.ilike(loc)) | (Laboratory.state.ilike(loc)) | (Laboratory.address.ilike(loc)))
    if category.strip():
        q = q.filter(Laboratory.product_category.ilike(f"%{category.strip()}%"))
    if requirement.strip():
        req = f"%{requirement.strip()}%"
        q = q.filter((Laboratory.testing_capabilities.ilike(req)) | (Laboratory.name.ilike(req)))

    rows = q.order_by(Laboratory.state.asc(), Laboratory.city.asc()).all()
    return LaboratoriesResponse(
        total=len(rows),
        data_notice=(
            "SAMPLE DIRECTORY NOTICE: Placeholder entries are marked 'sample_demo'. "
            "Always confirm active lab recognition on bis.gov.in/laboratory-services/bis-recognized-labs/."
        ),
        items=[
            LaboratoryOut(
                id=lab.id,
                name=lab.name,
                address=lab.address,
                city=lab.city,
                state=lab.state,
                product_category=lab.product_category,
                testing_capabilities=lab.testing_capabilities,
                contact_email=lab.contact_email,
                contact_phone=lab.contact_phone,
                official_source=lab.official_source,
                last_verified_date=lab.last_verified_date,
                verification_status=lab.verification_status,
            )
            for lab in rows
        ],
    )
