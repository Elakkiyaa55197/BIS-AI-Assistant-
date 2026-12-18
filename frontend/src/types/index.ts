export type UserRole = "industry" | "consumer" | "administrator";

export interface RoleOption {
  id: UserRole;
  label: string;
  shortLabel: string;
  description: string;
}

export const ROLE_OPTIONS: RoleOption[] = [
  {
    id: "industry",
    label: "Industry / Manufacturer",
    shortLabel: "Industry",
    description: "Standards compliance, QCO checks, certification schemes, and BIS-recognized testing labs.",
  },
  {
    id: "consumer",
    label: "Consumer",
    shortLabel: "Consumer",
    description: "ISI mark verification guidance, Hallmarking & HUID awareness, and consumer complaint channels.",
  },
  {
    id: "administrator",
    label: "Administrator",
    shortLabel: "Admin",
    description: "Authorized document uploads, ingestion monitoring, standards governance, and query audit.",
  },
];

export interface SourceReference {
  title: string;
  standard_number?: string | null;
  clause_number?: string | null;
  url: string;
  verification_status: string;
}

export interface ChatResponse {
  conversation_id: string;
  message_id: string;
  answer: string;
  detected_intent: string;
  ai_mode: "demo_knowledge_mode" | "rag_grounded" | "foundation_unconfigured";
  model_used?: string | null;
  guidance_classification: string;
  grounding_status: string;
  sources: SourceReference[];
  disclaimer: string;
}

export interface ChatMessageRecord {
  id: string;
  sender: "user" | "assistant" | "system";
  content: string;
  grounding_status: string;
  sources: SourceReference[];
  created_at: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  role_context: string;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface ConversationDetail {
  id: string;
  title: string;
  role_context: string;
  created_at: string;
  messages: ChatMessageRecord[];
}

export interface StandardClause {
  id: string;
  clause_number: string;
  clause_title: string;
  content_summary: string;
}

export interface StandardRecord {
  id: string;
  standard_number: string;
  title: string;
  category: string;
  description: string;
  edition?: string | null;
  publication_date?: string | null;
  amendment_info?: string | null;
  status: string;
  verification_status: string;
  official_url: string;
  is_sample_data: boolean;
  clauses: StandardClause[];
}

export interface StandardsSearchResponse {
  total: number;
  data_notice: string;
  items: StandardRecord[];
}

export interface GuidanceSection {
  label: string;
  classification: "mandatory_check_required" | "general_guidance";
  details: string[];
}

export interface CertificationGuideResponse {
  product_name: string;
  product_category: string;
  is_preliminary_guidance: boolean;
  potentially_applicable_standards: StandardRecord[];
  relevant_scheme_summary: string;
  documentation_requirements: GuidanceSection;
  testing_guidance: GuidanceSection;
  official_application_links: SourceReference[];
  items_requiring_verification: string[];
}

export interface LaboratoryRecord {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  product_category: string;
  testing_capabilities: string;
  contact_email?: string | null;
  contact_phone?: string | null;
  official_source: string;
  last_verified_date?: string | null;
  verification_status: string;
}

export interface LaboratoriesResponse {
  total: number;
  data_notice: string;
  items: LaboratoryRecord[];
}

export interface ConsumerAssistResponse {
  topic: string;
  title: string;
  guidance_points: string[];
  verification_steps: string[];
  important_limitation: string;
  official_links: SourceReference[];
}

export interface DocumentRecord {
  id: string;
  title: string;
  standard_number?: string | null;
  edition?: string | null;
  publication_date?: string | null;
  amendment_info?: string | null;
  source_url?: string | null;
  file_name: string;
  file_size_bytes: number;
  mime_type?: string | null;
  ingestion_status: string;
  verification_status: string;
  created_at: string;
}

export interface DocumentsListResponse {
  total: number;
  items: DocumentRecord[];
}

export interface DashboardSummaryResponse {
  role: string;
  metrics: {
    standards_catalog: number;
    recognized_labs: number;
    indexed_documents: number;
    recent_queries_count: number;
  };
  recent_queries: Array<{
    id: string;
    query_text: string;
    detected_intent: string | null;
    role_context: string;
    response_status: string;
    created_at: string;
  }>;
  official_resources: SourceReference[];
  system_status: {
    ai_provider: string;
    ai_model: string;
    ai_configured: boolean;
    ai_message: string;
    data_mode: string;
  };
}

export interface HealthStatus {
  status: string;
  service: string;
  environment: string;
  database_connected: boolean;
  standards_records: number;
  ai_configured: boolean;
}
