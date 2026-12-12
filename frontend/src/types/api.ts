export type UserRole =
  "admin" | "project_manager" | "security_analyst" | "researcher";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in_minutes: number;
  user: User;
}

export interface ProjectItem {
  id: string;
  name: string;
  code: string;
  sector: string;
  location: string;
  status: "active" | "at_risk" | "completed";
  description: string;
  document_count: number;
  open_risk_count: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentItem {
  id: string;
  project_id: string | null;
  filename: string;
  original_filename: string;
  sha256_hash: string;
  file_size_bytes: number;
  mime_type: string;
  file_format: string;
  page_count: number;
  is_scanned: boolean;
  ocr_applied: boolean;
  status: "pending" | "processing" | "completed" | "failed";
  error_message: string | null;
  metadata_json: Record<string, unknown>;
  chunk_count: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentChunkItem {
  id: string;
  document_id: string;
  chunk_index: number;
  page_number: number;
  content: string;
  token_estimate: number;
  char_start: number;
  char_end: number;
}

export interface BackgroundJobItem {
  id: string;
  document_id: string | null;
  job_type: string;
  status: "queued" | "running" | "completed" | "failed";
  progress_pct: number;
  result_summary: string | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface CitationItem {
  passage_id: string;
  document_id: string;
  document_name: string;
  page_number: number;
  chunk_index: number;
  excerpt: string;
  retrieval_similarity: number;
}

export interface ResearchMessage {
  id: string;
  session_id: string;
  role: "user" | "assistant";
  content: string;
  citations_json: CitationItem[];
  retrieval_metadata_json: Record<string, unknown>;
  created_at: string;
}

export interface ResearchSession {
  id: string;
  project_id: string | null;
  title: string;
  selected_document_ids: string[];
  created_at: string;
  updated_at: string;
  messages: ResearchMessage[];
}

export interface ComparisonFinding {
  category: "similarity" | "difference" | "conflict" | "missing_information";
  title: string;
  description: string;
  supporting_citations: CitationItem[];
}

export interface CompareResponse {
  report_id: string | null;
  documents_compared: string[];
  summary: string;
  similarities: ComparisonFinding[];
  differences: ComparisonFinding[];
  conflicts: ComparisonFinding[];
  missing_information: ComparisonFinding[];
  markdown_report: string;
}

export interface ReportItem {
  id: string;
  project_id: string | null;
  report_type: string;
  title: string;
  source_document_ids: string[];
  content_markdown: string;
  structured_data_json: Record<string, unknown>;
  status: string;
  created_at: string;
}

export interface RiskItem {
  id: string;
  project_id: string | null;
  document_id: string | null;
  document_name: string | null;
  title: string;
  category: string;
  severity: "critical" | "high" | "medium" | "low";
  status: "open" | "resolved";
  source_page: number | null;
  evidence_excerpt: string;
  created_at: string;
  resolved_at: string | null;
}

export interface ProjectAnalyticsResponse {
  project: ProjectItem;
  document_count: number;
  processed_count: number;
  failed_count: number;
  total_chunks: number;
  format_distribution: Array<{ format: string; count: number }>;
  open_risks: number;
  resolved_risks: number;
  risks: RiskItem[];
  construction_signals: {
    progress_and_delays: Array<{
      document: string;
      page: number;
      excerpt: string;
    }>;
    quality_inspections: Array<{
      document: string;
      page: number;
      excerpt: string;
    }>;
    safety_observations: Array<{
      document: string;
      page: number;
      excerpt: string;
    }>;
    contractor_records: Array<{
      document: string;
      page: number;
      excerpt: string;
    }>;
  };
  ai_summary: string | null;
  ai_summary_citations: CitationItem[];
}

export interface ExecutiveAnalytics {
  has_historical_data: boolean;
  total_documents: number;
  processed_documents: number;
  total_projects: number;
  ai_queries: number;
  processing_success_rate: number | null;
  outstanding_risks: number;
  resolved_risks: number;
  last_synchronized_at: string;
  daily_processing: Array<{
    date: string;
    uploads: number;
    processed: number;
    failed: number;
    queries: number;
    responses: number;
  }>;
  format_distribution: Array<{
    format: string;
    count: number;
    percentage: number;
  }>;
  project_performance: Array<{
    project_id: string;
    project_name: string;
    documents: number;
    processed: number;
    open_risks: number;
  }>;
  risk_breakdown: Array<{
    severity: string;
    open_count: number;
    resolved_count: number;
  }>;
}

export interface DashboardStats {
  total_documents: number;
  processed_documents: number;
  processing_documents: number;
  failed_documents: number;
  total_chunks: number;
  total_storage_bytes: number;
  total_reports: number;
  total_research_sessions: number;
  recent_documents: DocumentItem[];
  recent_jobs: BackgroundJobItem[];
  recent_sessions: ResearchSession[];
}

export interface SecurityTestResultItem {
  id: string;
  test_code: string;
  test_name: string;
  category: string;
  severity: "critical" | "high" | "medium" | "low";
  expected_result: string;
  actual_result: string;
  status: "passed" | "failed" | "not_tested" | "needs_review";
  execution_ms: number;
  description: string;
  methodology: string;
  evidence: string;
  affected_component: string;
  remediation: string;
  executed_at: string;
}

export interface SecurityRunItem {
  id: string;
  triggered_by_email: string;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  not_tested_count: number;
  needs_review_count: number;
  security_score: number | null;
  methodology_note: string;
  created_at: string;
  results: SecurityTestResultItem[];
}

export interface SecurityOverview {
  latest_run: SecurityRunItem | null;
  category_summary: Array<{
    category: string;
    passed: number;
    failed: number;
    needs_review: number;
    score: number;
  }>;
  severity_summary: Array<{
    severity: string;
    passed: number;
    failed: number;
    needs_review: number;
    total: number;
  }>;
  historical_runs: Array<{
    id: string;
    created_at: string;
    passed: number;
    failed: number;
    needs_review: number;
    score: number | null;
  }>;
  insufficient_evidence: boolean;
}

export interface AuditLogItem {
  id: string;
  actor_email: string;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  status: string;
  ip_address: string;
  details_json: Record<string, unknown>;
  created_at: string;
}

export interface RuntimeSettings {
  app_name: string;
  app_env: string;
  llm_provider: string;
  embedding_provider: string;
  llm_model: string;
  embedding_model: string;
  chunk_size_chars: number;
  chunk_overlap_chars: number;
  retrieval_top_k: number;
  max_upload_size_mb: number;
  max_files_per_upload: number;
  database_dialect: string;
  task_backend: string;
  ocr_available: boolean;
}

export interface ReadinessResponse {
  status: string;
  checks: {
    database: string;
    redis: { status: string; detail?: string };
    worker: { status: string; mode?: string };
    ai_provider: {
      status: string;
      llm_provider?: string;
      embedding_provider?: string;
    };
    ocr_binary: string;
  };
  metrics: {
    failed_background_jobs: number;
  };
  timestamp: string;
}
