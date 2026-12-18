# BIS Sahayak AI (SIH 2026 – Problem Statement ID: SIH26107)

**AI-Powered Intelligent Assistant for Indian Standards and BIS Services for Industries and Consumers.**

## Overview

BIS Sahayak AI is a full-stack web platform designed to help Indian industries, MSMEs, startups, manufacturers, and consumers discover Indian Standards, navigate Bureau of Indian Standards (BIS) certification procedures, locate recognized testing laboratories, access hallmarking and consumer guidance, and ask standards-related questions backed by verified documentation.

> **Foundation Stage Notice:** This repository currently establishes the modular full-stack foundation (React 19 + TypeScript frontend, FastAPI + SQLAlchemy backend, PostgreSQL/pgvector schema, and initial module routes). Sample/demo records are clearly labelled, and advanced Groq/RAG AI generation will be connected in the next phase.

## Project Structure

```text
bis-sahayak-ai/
├── frontend/               # React 19 + TypeScript + Vite + Tailwind CSS + shadcn/ui
│   └── src/
│       ├── components/     # Reusable UI primitives and domain widgets
│       ├── pages/          # Module pages (Dashboard, Assistant, Standards, etc.)
│       ├── layouts/        # App shell, navigation sidebar, topbar
│       ├── hooks/          # Custom React hooks (API health, role context)
│       ├── services/       # Typed API client for FastAPI backend
│       ├── types/          # Shared TypeScript interfaces and role types
│       └── utils/          # Formatting and class-merging helpers
├── backend/                # Python FastAPI + Pydantic + SQLAlchemy REST API
│   ├── app/
│   │   ├── api/            # Modular FastAPI route handlers (/api/*)
│   │   ├── core/           # Configuration, logging, security helpers
│   │   ├── models/         # SQLAlchemy ORM models (PostgreSQL + pgvector)
│   │   ├── schemas/        # Pydantic request/response schemas
│   │   ├── services/       # Business logic and directory/standards services
│   │   ├── ai/             # LLM client abstraction (Groq/Llama 3.3 planned)
│   │   ├── rag/            # Document ingestion & retrieval pipeline modules
│   │   ├── database/       # Engine, session management, SQL schema DDL
│   │   └── utils/          # Validation and helper utilities
│   └── tests/              # Pytest API and health tests
└── docs/                   # Architecture and setup documentation
```

## Quick Start

### 1. Backend (FastAPI)

```powershell
cd bis-sahayak-ai\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

API documentation is available at `http://localhost:8000/docs`.

### 2. Frontend (React + Vite)

```powershell
cd bis-sahayak-ai\frontend
npm install
copy .env.example .env
npm run dev
```

The frontend runs on `http://localhost:5173` and connects to the backend API at `http://localhost:8000`.
