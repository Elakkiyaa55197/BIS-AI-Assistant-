from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import health
from app.api.router import api_router
from app.core.config import get_settings
from app.core.logging import configure_logging
from app.database.seed import seed_initial_sample_data
from app.database.session import Base, SessionLocal, engine
import app.models  # noqa: F401  # Ensure all SQLAlchemy models are registered

configure_logging()
logger = logging.getLogger("bis_sahayak")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database tables and seed clearly labelled sample records."""
    logger.info("Initializing BIS Sahayak AI backend foundation...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_sample_data(db)
    finally:
        db.close()
    yield
    logger.info("Shutting down BIS Sahayak AI backend.")


settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description=(
        "Backend REST API for BIS Sahayak AI (SIH 2026 — SIH26107): "
        "Indian Standards discovery, certification guidance, testing laboratory directory, "
        "consumer assistance, and modular RAG pipeline foundation."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(api_router)
