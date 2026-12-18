from dataclasses import dataclass


@dataclass
class IngestionPlan:
    supported_extractors: list[str]
    chunking_strategy: str
    embedding_model: str
    status: str


def describe_ingestion_capabilities() -> IngestionPlan:
    """
    Document ingestion pipeline specification (PyMuPDF, pdfplumber, Tesseract OCR).
    Full extraction, clause chunking, and embedding generation will be enabled in the AI phase.
    """
    return IngestionPlan(
        supported_extractors=["PyMuPDF (planned)", "pdfplumber (planned)", "Tesseract OCR (planned)"],
        chunking_strategy="Clause-aware structural splitting (planned)",
        embedding_model="sentence-transformers/all-MiniLM-L6-v2",
        status="queued_for_ai_phase",
    )
