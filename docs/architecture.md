# BIS Sahayak AI — Architecture & File Guide

## Overview

BIS Sahayak AI follows a clean monorepo architecture separating the React 19 + TypeScript frontend from the Python FastAPI backend and PostgreSQL/pgvector schema.

## Directory & File Guide

### Root (`bis-sahayak-ai/`)
- `.gitignore`: Excludes `node_modules`, Python `.venv`, `.env` secrets, uploads, and build artifacts.
- `README.md`: Local setup instructions and module overview.

### Backend (`bis-sahayak-ai/backend/`)
- `app/main.py`: FastAPI entrypoint, CORS configuration, lifespan database initialization, and sample seed trigger.
- `app/core/config.py`: `pydantic-settings` environment variable loader (`DATABASE_URL`, `GROQ_API_KEY`, `CORS_ORIGINS`, Supabase keys).
- `app/core/logging.py`: Centralized application logging setup.
- `app/core/security.py`: Role-based access control (`UserRole`, `require_roles`), upload filename/extension sanitization.
- `app/database/session.py`: SQLAlchemy engine and scoped `get_db()` session dependency.
- `app/database/schema.sql`: Production PostgreSQL + `pgvector` DDL for all 14 core tables.
- `app/database/seed.py`: Clearly labelled `sample_demo` seed entries so no mock data is misrepresented as verified BIS records.
- `app/models/entities.py`: SQLAlchemy 2.0 ORM definitions for users, profiles, products, standards, clauses, documents, chunks, schemes, labs, notifications, conversations, messages, query history, and feedback.
- `app/schemas/api_schemas.py`: Pydantic v2 request/response contracts.
- `app/ai/client.py`: Groq Llama 3.3 70B adapter and readiness check.
- `app/rag/pipeline.py`: 9-step modular RAG pipeline skeleton returning grounded status and official BIS references.
- `app/rag/ingestion.py`: Document extraction/chunking specification for PyMuPDF, pdfplumber, Tesseract OCR, and Sentence Transformers.
- `app/api/*.py`: Modular FastAPI routers (`/api/chat`, `/api/standards/*`, `/api/certification/guide`, `/api/laboratories`, `/api/consumer/assist`, `/api/documents/*`, `/api/reports/generate`, `/api/dashboard/summary`, `/health`).

### Frontend (`bis-sahayak-ai/frontend/`)
- `src/index.css`: Tailwind CSS setup and enterprise navy/emerald/slate design tokens.
- `src/types/index.ts`: Shared TypeScript types matching backend schemas and the three user roles (`industry`, `consumer`, `administrator`).
- `src/services/api.ts`: Typed `fetch` client wrapping all backend REST endpoints and forwarding active role headers.
- `src/hooks/useRole.tsx`: React context managing the active user role experience (`Industry / Manufacturer`, `Consumer`, `Administrator`).
- `src/layouts/AppLayout.tsx`: Responsive sidebar + top header shell with role switcher, API connectivity indicator, and mobile drawer.
- `src/components/ui/*`: Reusable shadcn-style UI primitives (`Button`, `Card`, `Badge`, `Input`, `AlertBanner`, `StateBlocks`).
- `src/pages/*`: Module pages for Home Dashboard, AI BIS Assistant, Standards Explorer, Certification Navigator, Testing Laboratory Finder, Consumer Assistance, and Admin Dashboard.
