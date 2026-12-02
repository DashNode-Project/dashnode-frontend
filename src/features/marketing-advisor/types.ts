export type MarketingMode = 'IMAGE_ONLY' | 'PROJECT_CONTEXT';
export type MarketingLanguage = 'es' | 'en';
export type MarketingAssetKind = 'IMAGE' | 'VIDEO';
export type ComplianceSeverity = 'HIGH' | 'MEDIUM' | 'LOW';

export interface MarketingAssetDTO {
  id: string;
  seq: number;
  asset_kind: MarketingAssetKind;
  filename: string;
  mime_type: string;
  size_bytes: number;
  sha256: string;
  width: number | null;
  height: number | null;
  duration_seconds: number | null;
  frame_count: number;
  signed_url: string;
  thumb_url: string | null;
}

export interface CompletedFeatureItem {
  story_id: string;
  title: string;
  user_role: string;
  feature: string;
  reason: string;
  acceptance_criteria: string;
  sprint_id: string | null;
  sprint_name: string | null;
  completed_at: string | null;
}

export interface CompletedFeatureListResponse {
  items: CompletedFeatureItem[];
  total: number;
  message: string | null;
}

export interface ContextPreviewResponse {
  story_ids: string[];
  rendered_text: string;
  char_count: number;
  pii_redacted: boolean;
  max_chars: number;
}

export interface ContextSnapshotDTO {
  id: string;
  story_ids: string[];
  rendered_text: string;
  char_count: number;
  pii_redacted: boolean;
  confirmed_by: string;
  confirmed_at: string;
}

export interface ConfirmContextResponse {
  snapshot: ContextSnapshotDTO;
  message: string;
}

export interface VideoFrameReference {
  second: number;
  note: string;
}

export interface AssetAnalysisPayload {
  analyzable?: boolean;
  description?: string;
  implicit_message?: string;
  tone?: string;
  apparent_audience?: {
    description: string;
    is_hypothesis: boolean;
  };
  visible_text?: string[];
  quality_observations?: string[];
  frame_references?: VideoFrameReference[];
}

export interface AssetAnalysisDTO {
  id: string;
  asset_id: string;
  reused: boolean;
  injection_flagged: boolean;
  result: AssetAnalysisPayload;
  model_id: string | null;
  input_tokens: number;
  output_tokens: number;
  latency_ms: number;
  created_at: string;
}

export interface AnalyzeAssetsResponse {
  query_id: string;
  status: string;
  analyses: AssetAnalysisDTO[];
  message: string;
}

export interface MarketReferenceDTO {
  title: string;
  url: string;
  source: string;
  published_at: string | null;
  summary: string;
  section: string;
}

export interface ComplianceFindingDTO {
  severity: ComplianceSeverity;
  section: string;
  excerpt: string;
  rule_code: string;
  rule_label: string;
}

export interface ValueArgumentItem {
  text: string;
  status: 'hypothesis' | 'verified';
}

export interface MarketingSuggestionContent {
  language: MarketingLanguage;
  summary: string;
  value_proposition?: {
    central_statement: string;
    arguments: ValueArgumentItem[];
  };
  audiences: Array<{
    segment: string;
    rationale: string;
    is_hypothesis: boolean;
  }>;
  channels: Array<{
    channel: string;
    rationale: string;
    share_percent: number;
  }>;
  channel_messages: Array<{
    channel: string;
    headline: string;
    body: string;
    cta: string;
  }>;
  creative_pieces: Array<{
    format: string;
    max_duration_seconds: number | null;
    scenes_or_content: string;
    on_screen_text: string;
  }>;
  relative_calendar: Array<{
    phase: string;
    offset: string;
    activities: string[];
  }>;
  kpis: Array<{
    metric: string;
    definition: string;
    measurement_method: string;
    baseline: string;
  }>;
  risks: string[];
}

export interface MarketingSuggestionDTO {
  id: string;
  language: MarketingLanguage;
  prompt_version: string;
  content: MarketingSuggestionContent;
  references: MarketReferenceDTO[];
  references_requested: boolean;
  references_status: string;
  compliance_findings: ComplianceFindingDTO[];
  compliance_rules_version: string;
  high_severity_count: number;
  model_id: string | null;
  input_tokens: number;
  output_tokens: number;
  latency_ms: number;
  interaction_id: string | null;
  created_at: string;
}

export interface GenerateSuggestionResponse {
  query_id: string;
  status: string;
  suggestion: MarketingSuggestionDTO;
  references_notice: string | null;
  message: string;
}

export interface ComplianceAckDTO {
  id: string;
  user_id: string;
  user_name: string;
  rules_version: string;
  had_high_severity: boolean;
  acknowledged_at: string;
}

export interface AcknowledgeComplianceResponse {
  acknowledgement: ComplianceAckDTO;
  message: string;
}

export interface CreateMarketingQueryResponse {
  query_id: string;
  status: string;
  mode: MarketingMode;
  language: MarketingLanguage;
  brief: string;
  brief_pii_redacted: boolean;
  pii_notice: string | null;
  assets: MarketingAssetDTO[];
  created_at: string;
  message: string;
}

export interface MarketingQueryDetailResponse {
  id: string;
  project_id: string;
  created_by: string;
  author_name: string;
  mode: MarketingMode;
  language: MarketingLanguage;
  brief: string;
  brief_pii_redacted: boolean;
  status: string;
  error_code: string | null;
  assets: MarketingAssetDTO[];
  context_snapshot: ContextSnapshotDTO | null;
  asset_analyses: AssetAnalysisDTO[];
  suggestion: MarketingSuggestionDTO | null;
  acknowledgements: ComplianceAckDTO[];
  acknowledged_by_current_user: boolean;
  can_delete: boolean;
  created_at: string;
  updated_at: string;
  expires_at: string;
}

export interface MarketingHistoryItemDTO {
  id: string;
  created_by: string;
  author_name: string;
  mode: MarketingMode;
  language: MarketingLanguage;
  status: string;
  brief_summary: string;
  findings_count: number;
  high_severity_count: number;
  asset_count: number;
  can_delete: boolean;
  created_at: string;
}

export interface MarketingHistoryListResponse {
  items: MarketingHistoryItemDTO[];
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
  message: string | null;
}

export interface DeleteMarketingQueryResponse {
  query_id: string;
  message: string;
}
