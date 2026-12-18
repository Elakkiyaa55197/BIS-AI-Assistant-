from fastapi import APIRouter
from app.schemas.api_schemas import (
    ConsumerAssistRequest,
    ConsumerAssistResponse,
    SourceReference,
)

router = APIRouter(prefix="/consumer", tags=["Consumer Assistance"])

TOPIC_GUIDANCE: dict[str, dict] = {
    "bis_marks": {
        "title": "Understanding Official BIS Certification Marks",
        "guidance_points": [
            "BIS issues distinct standard marks for certified products, electronics registrations, and hallmarked precious metals.",
            "Always inspect the licence or registration number printed alongside the mark rather than relying solely on a logo graphic.",
        ],
        "verification_steps": [
            "Open the official BIS Care mobile app or BIS official verification portal.",
            "Enter the CM/L (licence) number, R-number (CRS), or HUID code to confirm live registration status.",
        ],
    },
    "isi_mark": {
        "title": "ISI Mark Guidance for Consumers",
        "guidance_points": [
            "The ISI mark indicates conformity to an Indian Standard under the BIS Product Certification Scheme.",
            "Genuine ISI-marked products carry a CM/L licence number and relevant Indian Standard reference on the product or packaging.",
        ],
        "verification_steps": [
            "Locate the CM/L number near the ISI mark.",
            "Verify licence validity, manufacturer name, and covered product variety using the official BIS Care app or bis.gov.in.",
        ],
    },
    "hallmarking": {
        "title": "Gold & Silver Hallmarking and HUID Awareness",
        "guidance_points": [
            "Hallmarked gold jewellery features the BIS logo, purity/fineness grade, and a 6-character alphanumeric HUID (Hallmark Unique Identification) code.",
            "Each HUID code is unique to an individual jewellery piece and can be checked officially.",
        ],
        "verification_steps": [
            "Ask the jeweller for the HUID code stamped on the article and listed on the invoice.",
            "Verify the HUID using 'Verify HUID' in the official BIS Care app.",
        ],
    },
    "quality_awareness": {
        "title": "Consumer Product Quality Awareness",
        "guidance_points": [
            "Check mandatory labelling details including manufacturer address, batch/lot info, and applicable certification marks.",
            "Avoid unlabelled products in categories covered by mandatory safety regulations.",
        ],
        "verification_steps": [
            "Verify product credentials through official BIS channels before purchase.",
            "Retain purchase invoices for warranty and regulatory grievance redressal.",
        ],
    },
    "complaints": {
        "title": "Filing a BIS Consumer Complaint",
        "guidance_points": [
            "Consumers can report suspected misuse of BIS marks, counterfeit ISI/HUID claims, or substandard certified products.",
            "Provide product photos, invoice details, seller information, and licence/HUID numbers when submitting an official complaint.",
        ],
        "verification_steps": [
            "Submit complaints via the official BIS Care app or the Public Grievances / Complaints portal on bis.gov.in.",
            "Track your complaint reference number directly through official BIS channels.",
        ],
    },
    "verification_procedures": {
        "title": "Official BIS Verification Procedures",
        "guidance_points": [
            "BIS Sahayak AI does not authenticate physical marks or uploaded product images independently.",
            "Official verification must always be performed via BIS Care or bis.gov.in databases.",
        ],
        "verification_steps": [
            "Note the exact CM/L number, CRS R-number, or 6-digit HUID.",
            "Validate against the live BIS registry via BIS Care or bis.gov.in.",
        ],
    },
}


@router.post("/assist", response_model=ConsumerAssistResponse)
def consumer_assist(payload: ConsumerAssistRequest) -> ConsumerAssistResponse:
    """Provide verified procedural guidance for consumer marks, hallmarking, and complaints."""
    entry = TOPIC_GUIDANCE[payload.topic]
    return ConsumerAssistResponse(
        topic=payload.topic,
        title=entry["title"],
        guidance_points=entry["guidance_points"],
        verification_steps=entry["verification_steps"],
        important_limitation=(
            "Important: This assistant does not authenticate marks from uploaded photos. "
            "Always confirm licence numbers, R-numbers, or HUID codes using the official BIS Care app or bis.gov.in."
        ),
        official_links=[
            SourceReference(
                title="BIS Official Consumer Portal",
                url="https://www.bis.gov.in/",
                verification_status="official_portal_reference",
            ),
            SourceReference(
                title="BIS Hallmarking Overview",
                url="https://www.bis.gov.in/hallmarking-overview/",
                verification_status="official_portal_reference",
            ),
        ],
    )
