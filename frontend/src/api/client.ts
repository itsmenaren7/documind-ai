import type {
  AuditLogItem,
  BackgroundJobItem,
  CitationItem,
  CompareResponse,
  DashboardStats,
  DocumentChunkItem,
  DocumentItem,
  ExecutiveAnalytics,
  ProjectAnalyticsResponse,
  ProjectItem,
  ReadinessResponse,
  ReportItem,
  ResearchMessage,
  ResearchSession,
  RiskItem,
  RuntimeSettings,
  SecurityOverview,
  SecurityRunItem,
  TokenResponse,
  User,
  UserRole,
} from "../types/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";
const TOKEN_STORAGE_KEY = "documind_access_token";

export function getStoredToken(): string | null {
  return typeof localStorage?.getItem === "function"
    ? localStorage.getItem(TOKEN_STORAGE_KEY)
    : null;
}

export function setStoredToken(token: string | null): void {
  if (typeof localStorage?.setItem !== "function") return;
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const errObj = data as { message?: string; detail?: string } | null;
    const msg =
      errObj?.message || errObj?.detail || `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

export const api = {
  register: (payload: { email: string; full_name: string; password: string }) =>
    request<TokenResponse>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<TokenResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  me: () => request<User>("/api/v1/auth/me"),

  // Projects & Risks
  listProjects: () => request<ProjectItem[]>("/api/v1/projects"),
  createProject: (payload: {
    name: string;
    code: string;
    sector: string;
    location: string;
    description: string;
  }) =>
    request<ProjectItem>("/api/v1/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProject: (
    id: string,
    payload: {
      name?: string;
      status?: string;
      location?: string;
      description?: string;
    },
  ) =>
    request<ProjectItem>(`/api/v1/projects/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  projectAnalytics: (id: string, includeAiSummary = false) =>
    request<ProjectAnalyticsResponse>(
      `/api/v1/projects/${id}/analytics?include_ai_summary=${includeAiSummary}`,
    ),
  listRisks: (params?: { project_id?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.project_id) qs.set("project_id", params.project_id);
    if (params?.status) qs.set("status", params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<RiskItem[]>(`/api/v1/risks${suffix}`);
  },
  updateRiskStatus: (riskId: string, status: "open" | "resolved") =>
    request<RiskItem>(`/api/v1/risks/${riskId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  // Documents
  uploadDocuments: (files: File[], projectId?: string | null) => {
    const form = new FormData();
    files.forEach((f) => form.append("files", f));
    if (projectId) form.append("project_id", projectId);
    return request<{
      uploaded: Array<{ document: DocumentItem; job_id: string }>;
      count: number;
    }>("/api/v1/documents/upload", { method: "POST", body: form });
  },

  listDocuments: (params?: {
    project_id?: string | null;
    file_format?: string;
    status?: string;
    search?: string;
    sort_by?: string;
    sort_dir?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.project_id) qs.set("project_id", params.project_id);
    if (params?.file_format) qs.set("file_format", params.file_format);
    if (params?.status) qs.set("status", params.status);
    if (params?.search) qs.set("search", params.search);
    if (params?.sort_by) qs.set("sort_by", params.sort_by);
    if (params?.sort_dir) qs.set("sort_dir", params.sort_dir);
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.offset) qs.set("offset", String(params.offset));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<DocumentItem[]>(`/api/v1/documents${suffix}`);
  },
  getDocument: (id: string) => request<DocumentItem>(`/api/v1/documents/${id}`),
  getDocumentChunks: (id: string) =>
    request<DocumentChunkItem[]>(`/api/v1/documents/${id}/chunks`),
  deleteDocument: (id: string) =>
    request<void>(`/api/v1/documents/${id}`, { method: "DELETE" }),

  // Jobs & Analytics
  listJobs: () => request<BackgroundJobItem[]>("/api/v1/jobs"),
  getJob: (id: string) => request<BackgroundJobItem>(`/api/v1/jobs/${id}`),
  dashboardStats: () => request<DashboardStats>("/api/v1/dashboard/stats"),
  executiveAnalytics: (days = 14, projectId?: string | null) => {
    const qs = new URLSearchParams({ days: String(days) });
    if (projectId) qs.set("project_id", projectId);
    return request<ExecutiveAnalytics>(
      `/api/v1/analytics/overview?${qs.toString()}`,
    );
  },

  // AI Research
  semanticSearch: (payload: {
    query: string;
    document_ids?: string[];
    top_k?: number;
  }) =>
    request<{ query: string; results: CitationItem[]; total_found: number }>(
      "/api/v1/research/search",
      { method: "POST", body: JSON.stringify(payload) },
    ),

  createSession: (payload: {
    title: string;
    selected_document_ids: string[];
    project_id?: string | null;
  }) =>
    request<ResearchSession>("/api/v1/research/sessions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listSessions: () => request<ResearchSession[]>("/api/v1/research/sessions"),
  getSession: (id: string) =>
    request<ResearchSession>(`/api/v1/research/sessions/${id}`),
  clearSession: (id: string) =>
    request<ResearchSession>(`/api/v1/research/sessions/${id}/messages`, {
      method: "DELETE",
    }),
  regenerateAnswer: (id: string, mode: string) =>
    request<ResearchMessage>(
      `/api/v1/research/sessions/${id}/regenerate?mode=${mode}`,
      {
        method: "POST",
      },
    ),
  askQuestion: (
    sessionId: string,
    payload: {
      question: string;
      document_ids?: string[];
      mode: string;
      top_k?: number;
    },
  ) =>
    request<ResearchMessage>(`/api/v1/research/sessions/${sessionId}/ask`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  streamQuestion: async (
    sessionId: string,
    payload: {
      question: string;
      document_ids?: string[];
      mode: string;
      top_k?: number;
    },
    onDelta: (chunk: string) => void,
  ): Promise<ResearchMessage> => {
    const token = getStoredToken();
    const res = await fetch(
      `${API_BASE}/api/v1/research/sessions/${sessionId}/stream`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      },
    );
    if (!res.ok || !res.body) {
      throw new ApiError(`Streaming failed (${res.status})`, res.status);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalMsg: ResearchMessage | null = null;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const parsed = JSON.parse(line.slice(6)) as {
          type: string;
          text?: string;
          message?: ResearchMessage;
        };
        if (parsed.type === "delta" && parsed.text) onDelta(parsed.text);
        if (parsed.type === "done" && parsed.message) finalMsg = parsed.message;
      }
    }
    if (!finalMsg)
      throw new ApiError("Stream ended without final response", 500);
    return finalMsg;
  },

  // Compare & Reports
  compareDocuments: (payload: {
    document_ids: string[];
    focus_topic?: string;
    save_as_report?: boolean;
  }) =>
    request<CompareResponse>("/api/v1/compare", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  generateReport: (payload: {
    report_type: string;
    document_ids: string[];
    project_id?: string | null;
    title?: string;
    custom_focus?: string;
  }) =>
    request<ReportItem>("/api/v1/reports/generate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listReports: (projectId?: string | null) =>
    request<ReportItem[]>(
      projectId ? `/api/v1/reports?project_id=${projectId}` : "/api/v1/reports",
    ),

  exportReportBlob: async (
    reportId: string,
    format: "markdown" | "json" | "csv" | "pdf",
  ) => {
    const token = getStoredToken();
    const res = await fetch(
      `${API_BASE}/api/v1/reports/${reportId}/export?format=${format}`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      },
    );
    if (!res.ok) throw new ApiError("Failed to export report", res.status);
    return res.blob();
  },

  // Security Center, Audit History & User Management
  securityOverview: () =>
    request<SecurityOverview>("/api/v1/security/overview"),
  runSecurityChecks: () =>
    request<SecurityRunItem>("/api/v1/security/run-checks", { method: "POST" }),
  listAuditLogs: (params?: { action?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.action) qs.set("action", params.action);
    if (params?.status) qs.set("status", params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<AuditLogItem[]>(`/api/v1/audit-logs${suffix}`);
  },
  listUsers: () => request<User[]>("/api/v1/users"),
  updateUserAccess: (
    userId: string,
    payload: { role?: UserRole; is_active?: boolean },
  ) =>
    request<User>(`/api/v1/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  runtimeSettings: () => request<RuntimeSettings>("/api/v1/settings/runtime"),
  readiness: () => request<ReadinessResponse>("/ready"),
};
