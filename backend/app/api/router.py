from fastapi import APIRouter
from app.api import (
    certification,
    chat,
    consumer,
    documents,
    laboratories,
    reports,
    standards,
)

api_router = APIRouter(prefix="/api")
api_router.include_router(chat.router)
api_router.include_router(standards.router)
api_router.include_router(certification.router)
api_router.include_router(laboratories.router)
api_router.include_router(consumer.router)
api_router.include_router(documents.router)
api_router.include_router(reports.router)
