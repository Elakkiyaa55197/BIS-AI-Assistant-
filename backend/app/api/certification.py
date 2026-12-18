from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import Standard
from app.schemas.api_schemas import (
    CertificationGuideRequest,
    CertificationGuideResponse,
    GuidanceSection,
    SourceReference,
    StandardOut,
)

router = APIRouter(prefix="/certification", tags=["BIS Certification Navigator"])


@router.post("/guide", response_model=CertificationGuideResponse)
def generate_certification_guide(
    payload: CertificationGuideRequest,
    db: Session = Depends(get_db),
) -> CertificationGuideResponse:
    """
    Generate structured certification navigation guidance clearly distinguishing
    mandatory verification items from general procedural guidance.
    """
    cat_matches = (
        db.query(Standard)
        .filter(Standard.category.ilike(f"%{payload.product_category.strip()}%"))
        .limit(5)
        .all()
    )

    standards_out = [
        StandardOut(
            id=s.id,
            standard_number=s.standard_number,
            title=s.title,
            category=s.category,
            description=s.description,
            edition=s.edition,
            publication_date=s.publication_date,
            amendment_info=s.amendment_info,
            status=s.status,
            verification_status=s.verification_status,
            official_url=s.official_url,
            is_sample_data=(s.status == "sample_demo"),
            clauses=[],
        )
        for s in cat_matches
    ]

    scheme_summary = (
        f"Preliminary navigation for '{payload.product_name}' ({payload.product_category}, "
        f"applicant type: {payload.manufacturer_type.upper()}). "
        "Confirm whether the product falls under a Quality Control Order (QCO) or Compulsory Registration Order "
        "before starting an application on Manakonline or CRS."
    )

    return CertificationGuideResponse(
        product_name=payload.product_name,
        product_category=payload.product_category,
        is_preliminary_guidance=True,
        potentially_applicable_standards=standards_out,
        relevant_scheme_summary=scheme_summary,
        documentation_requirements=GuidanceSection(
            label="Documentation Checklist (General Guidance)",
            classification="general_guidance",
            details=[
                "Business registration / factory license / MSME Udyam registration (if applicable).",
                "Manufacturing process flow chart and list of machinery & quality control equipment.",
                "Product technical specifications, drawings, and brand/trademark authorization.",
                "Test report from a BIS-recognized laboratory (confirm exact scheme checklist on Manakonline).",
            ],
        ),
        testing_guidance=GuidanceSection(
            label="Testing & Laboratory Verification (Mandatory Check Required)",
            classification="mandatory_check_required",
            details=[
                "Verify exact applicable Indian Standard and mandatory Quality Control Order (QCO) status with BIS.",
                "Select only a laboratory currently recognized by BIS for the exact scope and standard.",
                "Ensure sample sealing and test report validity rules match the target BIS scheme.",
            ],
        ),
        official_application_links=[
            SourceReference(
                title="BIS Manakonline Portal",
                url="https://www.manakonline.in/",
                verification_status="official_portal_reference",
            ),
            SourceReference(
                title="BIS Compulsory Registration Scheme (CRS) Portal",
                url="https://www.crsbis.in/BIS/",
                verification_status="official_portal_reference",
            ),
            SourceReference(
                title="BIS Official Website — Conformity Assessment",
                url="https://www.bis.gov.in/",
                verification_status="official_portal_reference",
            ),
        ],
        items_requiring_verification=[
            "Confirm whether the product is notified under a mandatory Quality Control Order (QCO).",
            "Confirm exact Indian Standard number, edition, and active amendments on the BIS Standards Portal.",
            "Confirm current application fee structure and MSME concessions directly on Manakonline.",
        ],
    )
