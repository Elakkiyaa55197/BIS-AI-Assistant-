from pathlib import Path
import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.core.security import UserRole, require_roles, validate_upload_filename
from app.database.session import get_db
from app.models import Document
from app.schemas.api_schemas import DocumentOut, DocumentsListResponse

router = APIRouter(prefix="/documents", tags=["Admin Document Management"])


def _to_document_out(doc: Document) -> DocumentOut:
    return DocumentOut(
        id=doc.id,
        title=doc.title,
        standard_number=doc.standard_number,
        edition=doc.edition,
        publication_date=doc.publication_date,
        amendment_info=doc.amendment_info,
        source_url=doc.source_url,
        file_name=doc.file_name,
        file_size_bytes=doc.file_size_bytes,
        mime_type=doc.mime_type,
        ingestion_status=doc.ingestion_status,
        verification_status=doc.verification_status,
        created_at=doc.created_at.isoformat() if doc.created_at else "",
    )


@router.get("", response_model=DocumentsListResponse)
def list_documents(db: Session = Depends(get_db)) -> DocumentsListResponse:
    """List uploaded and placeholder documents with ingestion metadata."""
    docs = db.query(Document).order_by(Document.created_at.desc()).all()
    return DocumentsListResponse(
        total=len(docs),
        items=[_to_document_out(d) for d in docs],
    )


@router.post("/upload", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    title: str = Form(...),
    standard_number: str | None = Form(default=None),
    edition: str | None = Form(default=None),
    publication_date: str | None = Form(default=None),
    amendment_info: str | None = Form(default=None),
    source_url: str | None = Form(default=None),
    db: Session = Depends(get_db),
    _admin_ctx: dict[str, str] = Depends(require_roles([UserRole.ADMINISTRATOR])),
) -> DocumentOut:
    """
    Upload an authorized BIS document for metadata registration and queued RAG ingestion.
    Restricted strictly to administrators.
    """
    settings = get_settings()
    safe_name = validate_upload_filename(file.filename or "")
    contents = await file.read()
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if len(contents) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(contents) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {settings.max_upload_size_mb} MB.",
        )

    upload_root = Path(settings.upload_dir)
    upload_root.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}_{safe_name}"
    (upload_root / stored_name).write_bytes(contents)

    doc = Document(
        title=title.strip(),
        standard_number=standard_number.strip() if standard_number else None,
        edition=edition.strip() if edition else None,
        publication_date=publication_date.strip() if publication_date else None,
        amendment_info=amendment_info.strip() if amendment_info else None,
        source_url=source_url.strip() if source_url else None,
        file_name=safe_name,
        file_size_bytes=len(contents),
        mime_type=file.content_type,
        ingestion_status="queued_for_extraction",
        verification_status="admin_uploaded_pending_indexing",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    return _to_document_out(doc)
