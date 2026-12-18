-- BIS Sahayak AI — PostgreSQL + pgvector Reference Schema
-- Target: Supabase PostgreSQL 15+ with pgvector extension enabled.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- 1. users
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    role VARCHAR(32) NOT NULL CHECK (role IN ('industry', 'consumer', 'administrator')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    auth_provider VARCHAR(64) NOT NULL DEFAULT 'supabase',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. user_profiles
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(255) NOT NULL,
    organization_name VARCHAR(255),
    organization_type VARCHAR(64),
    state VARCHAR(100),
    city VARCHAR(100),
    preferred_language VARCHAR(16) NOT NULL DEFAULT 'en',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. certification_schemes
CREATE TABLE IF NOT EXISTS certification_schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_code VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    target_audience VARCHAR(128) NOT NULL,
    official_url TEXT NOT NULL,
    is_sample BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. standards
CREATE TABLE IF NOT EXISTS standards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    standard_number VARCHAR(64) NOT NULL UNIQUE,
    title VARCHAR(512) NOT NULL,
    category VARCHAR(128) NOT NULL,
    description TEXT NOT NULL,
    edition VARCHAR(64),
    publication_date DATE,
    amendment_info VARCHAR(255),
    status VARCHAR(64) NOT NULL DEFAULT 'sample_demo',
    verification_status VARCHAR(64) NOT NULL DEFAULT 'unverified_sample',
    official_url TEXT NOT NULL,
    scheme_id UUID REFERENCES certification_schemes(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_standards_category ON standards(category);
CREATE INDEX IF NOT EXISTS idx_standards_number ON standards(standard_number);

-- 5. standard_clauses
CREATE TABLE IF NOT EXISTS standard_clauses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    standard_id UUID NOT NULL REFERENCES standards(id) ON DELETE CASCADE,
    clause_number VARCHAR(64) NOT NULL,
    clause_title VARCHAR(255) NOT NULL,
    content_summary TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (standard_id, clause_number)
);
CREATE INDEX IF NOT EXISTS idx_standard_clauses_std ON standard_clauses(standard_id);

-- 6. products
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    category VARCHAR(128) NOT NULL,
    intended_application TEXT,
    mandatory_certification_flag BOOLEAN NOT NULL DEFAULT FALSE,
    primary_standard_id UUID REFERENCES standards(id) ON DELETE SET NULL,
    scheme_id UUID REFERENCES certification_schemes(id) ON DELETE SET NULL,
    is_sample BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

-- 7. documents
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(512) NOT NULL,
    standard_number VARCHAR(64),
    edition VARCHAR(64),
    publication_date VARCHAR(64),
    amendment_info VARCHAR(255),
    source_url TEXT,
    file_name VARCHAR(255) NOT NULL,
    file_size_bytes BIGINT NOT NULL DEFAULT 0,
    mime_type VARCHAR(128),
    ingestion_status VARCHAR(32) NOT NULL DEFAULT 'pending',
    verification_status VARCHAR(64) NOT NULL DEFAULT 'pending_review',
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(ingestion_status);

-- 8. document_chunks
CREATE TABLE IF NOT EXISTS document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    clause_number VARCHAR(64),
    chunk_text TEXT NOT NULL,
    token_count INTEGER NOT NULL DEFAULT 0,
    embedding VECTOR(384),
    metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_document_chunks_doc ON document_chunks(document_id);
-- Enable once chunks are populated:
-- CREATE INDEX idx_document_chunks_embedding ON document_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- 9. laboratories
CREATE TABLE IF NOT EXISTS laboratories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(128) NOT NULL,
    state VARCHAR(128) NOT NULL,
    product_category VARCHAR(128) NOT NULL,
    testing_capabilities TEXT NOT NULL,
    contact_email VARCHAR(255),
    contact_phone VARCHAR(64),
    official_source TEXT NOT NULL,
    last_verified_date DATE,
    verification_status VARCHAR(64) NOT NULL DEFAULT 'sample_demo',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_laboratories_location ON laboratories(state, city);
CREATE INDEX IF NOT EXISTS idx_laboratories_category ON laboratories(product_category);

-- 10. notifications
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    category VARCHAR(64) NOT NULL DEFAULT 'system',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);

-- 11. conversations
CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role_context VARCHAR(32) NOT NULL DEFAULT 'consumer',
    title VARCHAR(255) NOT NULL DEFAULT 'New Conversation',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id);

-- 12. chat_messages
CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender VARCHAR(32) NOT NULL CHECK (sender IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    sources_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    grounding_status VARCHAR(64) NOT NULL DEFAULT 'foundation_notice',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_chat_messages_conv ON chat_messages(conversation_id, created_at);

-- 13. query_history
CREATE TABLE IF NOT EXISTS query_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    role_context VARCHAR(32) NOT NULL DEFAULT 'consumer',
    query_text TEXT NOT NULL,
    detected_intent VARCHAR(64),
    response_status VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_query_history_created ON query_history(created_at DESC);

-- 14. feedback
CREATE TABLE IF NOT EXISTS feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID REFERENCES chat_messages(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    rating VARCHAR(32) NOT NULL CHECK (rating IN ('helpful', 'inaccurate', 'unsupported')),
    comment TEXT,
    review_status VARCHAR(32) NOT NULL DEFAULT 'open',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(review_status);
