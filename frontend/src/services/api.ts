import type {
  CertificationGuideResponse,
  ChatResponse,
  ConsumerAssistResponse,
  DashboardSummaryResponse,
  DocumentRecord,
  DocumentsListResponse,
  HealthStatus,
  LaboratoriesResponse,
  StandardsSearchResponse,
  UserRole,
} from "@/types";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

function buildUrl(path: string): string {
  return API_BASE ? `${API_BASE}${path}` : path;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { role?: UserRole } = {}
): Promise<T> {
  const { role = "consumer", headers, ...rest } = options;
  const isFormData = rest.body instanceof FormData;

  const response = await fetch(buildUrl(path), {
    ...rest,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      "X-User-Role": role,
      ...headers,
    },
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.detail) {
        detail = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
      }
    } catch {
      // Ignore JSON parse fallback
    }
    throw new Error(detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const apiClient = {
  getHealth: () => apiRequest<HealthStatus>("/health"),

  getDashboardSummary: (role: UserRole) =>
    apiRequest<DashboardSummaryResponse>(`/api/dashboard/summary?role=${encodeURIComponent(role)}`, {
      role,
    }),

  sendChat: (payload: {
    query: string;
    conversation_id?: string | null;
    role_context: UserRole;
  }) =>
    apiRequest<ChatResponse>("/api/chat", {
      method: "POST",
      role: payload.role_context,
      body: JSON.stringify(payload),
    }),

  listConversations: (role?: UserRole) =>
    apiRequest<import("@/types").ConversationSummary[]>(
      `/api/chat/conversations${role ? `?role_context=${encodeURIComponent(role)}` : ""}`,
      { role }
    ),

  getConversation: (conversationId: string, role: UserRole) =>
    apiRequest<import("@/types").ConversationDetail>(
      `/api/chat/conversations/${encodeURIComponent(conversationId)}`,
      { role }
    ),

  deleteConversation: (conversationId: string, role: UserRole) =>
    apiRequest<void>(`/api/chat/conversations/${encodeURIComponent(conversationId)}`, {
      method: "DELETE",
      role,
    }),

  searchStandards: (payload: {
    query?: string;
    standard_number?: string;
    category?: string;
    status?: string;
    limit?: number;
  }) =>
    apiRequest<StandardsSearchResponse>("/api/standards/search", {
      method: "POST",
      body: JSON.stringify({
        query: payload.query ?? "",
        standard_number: payload.standard_number ?? "",
        category: payload.category ?? "",
        status: payload.status ?? "",
        limit: payload.limit ?? 25,
      }),
    }),

  getCertificationGuide: (payload: {
    product_name: string;
    product_category: string;
    intended_application: string;
    manufacturer_type: "msme" | "large_industry" | "startup" | "importer";
    attributes: string[];
  }) =>
    apiRequest<CertificationGuideResponse>("/api/certification/guide", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getLaboratories: (params: { location?: string; category?: string; requirement?: string }) => {
    const search = new URLSearchParams();
    if (params.location) search.set("location", params.location);
    if (params.category) search.set("category", params.category);
    if (params.requirement) search.set("requirement", params.requirement);
    const qs = search.toString();
    return apiRequest<LaboratoriesResponse>(`/api/laboratories${qs ? `?${qs}` : ""}`);
  },

  getConsumerAssist: (payload: {
    topic:
      | "bis_marks"
      | "isi_mark"
      | "hallmarking"
      | "quality_awareness"
      | "complaints"
      | "verification_procedures";
    question?: string;
  }) =>
    apiRequest<ConsumerAssistResponse>("/api/consumer/assist", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listDocuments: (role: UserRole) =>
    apiRequest<DocumentsListResponse>("/api/documents", { role }),

  uploadDocument: (formData: FormData, role: UserRole) =>
    apiRequest<DocumentRecord>("/api/documents/upload", {
      method: "POST",
      role,
      body: formData,
    }),

  generateReport: (payload: {
    report_type: "compliance_checklist" | "standards_summary" | "query_audit";
    title: string;
    parameters?: Record<string, unknown>;
  }) =>
    apiRequest<{
      report_id: string;
      report_type: string;
      title: string;
      generated_at: string;
      status: string;
      sections: Array<{ heading: string; items: string[] }>;
      disclaimer: string;
    }>("/api/reports/generate", {
      method: "POST",
      body: JSON.stringify({ ...payload, parameters: payload.parameters ?? {} }),
    }),
};
