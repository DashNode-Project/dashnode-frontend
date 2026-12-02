export interface DesignImageDTO {
  id: string;
  seq: number;
  width: number;
  height: number;
  mime_type: string;
  size_bytes: number;
  sha256: string;
  signed_url: string;
  thumb_url: string | null;
}

export interface UploadDesignResponse {
  upload_id: string;
  title: string | null;
  status: string;
  images: DesignImageDTO[];
  created_at: string;
  expires_at: string;
  message: string;
}

export interface DesignUploadListItem {
  upload_id: string;
  title: string | null;
  status: string;
  image_count: number;
  images: DesignImageDTO[];
  latest_analysis_id: string | null;
  latest_analysis_status: string | null;
  latest_validation_status: string | null;
  created_at: string;
  expires_at: string;
}

export interface DesignUploadListResponse {
  items: DesignUploadListItem[];
}

export interface StartAnalysisResponse {
  analysis_id: string;
  upload_id: string;
  status: string;
  reused: boolean;
  message: string;
}

export interface AnalysisComponent {
  component_id: string;
  kind: string;
  label: string;
  required_field?: boolean | null;
  data_type?: string | null;
  image_seq?: number | null;
  source_ref?: string;
}

export interface AnalysisScreen {
  screen_id: string;
  name: string;
  purpose: string;
  image_seq?: number | null;
  source_ref?: string;
  components: AnalysisComponent[];
  states: string[];
}

export interface AnalysisFlow {
  from: string;
  to: string;
  trigger: string;
}

export interface AnalysisResult {
  is_ui: boolean;
  screens: AnalysisScreen[];
  flows: AnalysisFlow[];
  questions: string[];
  assumptions: string[];
  accessibility_observations: string[];
}

export interface DesignAnalysisDetail {
  analysis_id: string;
  upload_id: string;
  project_id: string;
  requested_by: string;
  status: 'PENDING' | 'PROCESSING' | 'DONE' | 'FAILED';
  progress_stage: string | null;
  validation_status: 'PENDING_VALIDATION' | 'VALIDATED' | 'REJECTED';
  validated_by: string | null;
  validated_at: string | null;
  reuse_key: string;
  prompt_version: string;
  schema_version: string;
  result: AnalysisResult | null;
  error_code: string | null;
  error_message: string | null;
  interaction_id: string | null;
  injection_flagged: boolean;
  input_tokens: number;
  output_tokens: number;
  latency_ms: number;
  model_id: string | null;
  created_at: string;
  images: DesignImageDTO[];
}

export interface ValidateAnalysisResponse {
  analysis_id: string;
  validation_status: 'PENDING_VALIDATION' | 'VALIDATED' | 'REJECTED';
  validated_by: string | null;
  validated_at: string | null;
  message: string;
}

export interface GenerateDraftsResponse {
  generation_id: string;
  analysis_id: string;
  status: string;
  draft_count: number;
  message: string;
}

export interface DraftCriterion {
  id: string;
  where: string;
  fields: string;
  validation: string;
  restriction: string;
  success: string;
  failure: string;
  technical_failure: string;
  source_ref: string | null;
  inferred: boolean;
  origin: 'design' | 'inferred' | 'manual';
}

export interface DraftTechSpec {
  model: string;
  api_contract: string;
  ui_ux: string;
  edge_cases: string;
}

export interface DraftTask {
  title: string;
  type: 'Frontend' | 'Backend' | 'BD' | 'QA';
  source_ref: string | null;
}

export interface DraftEstimate {
  points: 1 | 2 | 3 | 5 | 8 | 13;
  rationale: string;
  split_warning: boolean;
}

export type DraftMoscow = 'Must have' | 'Should have' | 'Could have' | "Won't have";

export interface DraftContent {
  title: string;
  role: string;
  feature: string;
  reason: string;
  criteria: DraftCriterion[];
  tech_spec: DraftTechSpec;
  dor: string[];
  dod: string[];
  tasks: DraftTask[];
  estimate: DraftEstimate;
  moscow: DraftMoscow;
  assumptions: string[];
  open_questions: string[];
}

export interface DuplicateCandidate {
  story_id: string;
  title: string;
  similarity: number;
}

export interface StoryDraft {
  id: string;
  analysis_id: string;
  project_id: string;
  created_by: string;
  position: number;
  status: 'DRAFT' | 'EDITED' | 'CONFIRMED' | 'DISCARDED' | 'IMPORTED';
  version: number;
  content: DraftContent;
  original_content: DraftContent;
  edited_fields: string[];
  trace_status: 'OK' | 'INFERRED_ONLY' | 'NO_TRAZABLE';
  suggested_epic_id: string | null;
  suggested_epic_name: string | null;
  suggested_sprint_id: string | null;
  placement_reason: string | null;
  duplicate_candidates: DuplicateCandidate[];
  duplicate_override: boolean;
  blocked_by_duplicate: boolean;
  imported_story_id: string | null;
  imported_story_code: string | null;
  created_at: string;
  updated_at: string;
}

export interface StoryDraftListResponse {
  analysis_id: string;
  items: StoryDraft[];
  trace_coverage_percent: number;
  confirmed_count: number;
  total_count: number;
}

export interface PlacementSuggestion {
  draft_id: string;
  epic: {
    id: string | null;
    name: string;
    is_new: boolean;
  };
  sprint: {
    id: string;
    name: string;
    status: string;
  } | null;
  duplicates: DuplicateCandidate[];
  reason: string;
  blocked_by_duplicate: boolean;
  message: string;
}

export interface EditDraftPayload {
  version: number;
  title?: string;
  role?: string;
  feature?: string;
  reason?: string;
  criteria?: DraftCriterion[];
  tech_spec?: DraftTechSpec;
  dor?: string[];
  dod?: string[];
  tasks?: DraftTask[];
  estimate?: DraftEstimate;
  moscow?: DraftMoscow;
  assumptions?: string[];
  open_questions?: string[];
  suggested_epic_id?: string | null;
  suggested_epic_name?: string | null;
  suggested_sprint_id?: string | null;
  clear_sprint?: boolean;
  duplicate_override?: boolean;
}

export interface DraftStatusActionResponse {
  draft_id: string;
  status: StoryDraft['status'];
  version: number;
  message: string;
}

export interface DraftHistoryItem {
  id: string;
  actor_id: string;
  action: string;
  field: string | null;
  old_value: unknown;
  new_value: unknown;
  at: string;
}

export interface DraftHistoryListResponse {
  draft_id: string;
  items: DraftHistoryItem[];
}

export interface ImportedDraftItem {
  draft_id: string;
  story_id: string;
  code: string;
  epic_id: string;
  tasks_created: number;
  already_imported: boolean;
}

export interface FailedDraftImportItem {
  draft_id: string;
  code: string;
  message: string;
}

export interface ImportDraftsResponse {
  imported: ImportedDraftItem[];
  failed: FailedDraftImportItem[];
  message: string;
}
