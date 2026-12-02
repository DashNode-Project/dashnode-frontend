import { env } from '@/config/env';
import { apiFormRequest, apiRequest } from '@/lib/api/client';
import { ApiError, NetworkError, parseErrorBody } from '@/lib/api/errors';
import type {
  DesignAnalysisDetail,
  DesignUploadListResponse,
  DraftHistoryListResponse,
  DraftStatusActionResponse,
  EditDraftPayload,
  GenerateDraftsResponse,
  ImportDraftsResponse,
  PlacementSuggestion,
  StartAnalysisResponse,
  StoryDraft,
  StoryDraftListResponse,
  UploadDesignResponse,
  ValidateAnalysisResponse,
} from './types';

function basePath(projectId: string): string {
  return `/projects/${projectId}/design-intake`;
}

/** Resolve backend-returned signed URLs without duplicating `/api/v1`. */
export function resolveSignedMediaUrl(rawUrl: string): string {
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  if (rawUrl.startsWith('/api/v1/')) {
    return `${env.apiBaseUrl}${rawUrl.slice('/api/v1'.length)}`;
  }
  return `${env.apiBaseUrl}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
}

export function listDesignUploads(projectId: string): Promise<DesignUploadListResponse> {
  return apiRequest<DesignUploadListResponse>(`${basePath(projectId)}/uploads`);
}

export function uploadDesignImages(
  projectId: string,
  files: File[],
  title: string,
  userConfirmedNoSensitiveData: boolean,
): Promise<UploadDesignResponse> {
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  if (title.trim()) {
    formData.append('title', title.trim());
  }
  formData.append(
    'user_confirmed_no_sensitive_data',
    userConfirmedNoSensitiveData ? 'true' : 'false',
  );
  return apiFormRequest<UploadDesignResponse>(`${basePath(projectId)}/uploads`, {
    method: 'POST',
    formData,
    timeoutMs: 60_000,
  });
}

export function startDesignAnalysis(
  projectId: string,
  uploadId: string,
  forceNew = false,
): Promise<StartAnalysisResponse> {
  return apiRequest<StartAnalysisResponse>(`${basePath(projectId)}/uploads/${uploadId}/analyses`, {
    method: 'POST',
    body: { force_new: forceNew },
  });
}

export function getDesignAnalysis(
  projectId: string,
  analysisId: string,
): Promise<DesignAnalysisDetail> {
  return apiRequest<DesignAnalysisDetail>(`${basePath(projectId)}/analyses/${analysisId}`);
}

export function validateDesignAnalysis(
  projectId: string,
  analysisId: string,
): Promise<ValidateAnalysisResponse> {
  return apiRequest<ValidateAnalysisResponse>(
    `${basePath(projectId)}/analyses/${analysisId}/validate`,
    { method: 'POST', body: {} },
  );
}

export function rejectDesignAnalysis(
  projectId: string,
  analysisId: string,
): Promise<ValidateAnalysisResponse> {
  return apiRequest<ValidateAnalysisResponse>(
    `${basePath(projectId)}/analyses/${analysisId}/reject`,
    { method: 'POST', body: {} },
  );
}

export function generateStoryDrafts(
  projectId: string,
  analysisId: string,
): Promise<GenerateDraftsResponse> {
  return apiRequest<GenerateDraftsResponse>(
    `${basePath(projectId)}/analyses/${analysisId}/drafts`,
    { method: 'POST', timeoutMs: 90_000 },
  );
}

export function listStoryDrafts(
  projectId: string,
  analysisId: string,
): Promise<StoryDraftListResponse> {
  return apiRequest<StoryDraftListResponse>(`${basePath(projectId)}/analyses/${analysisId}/drafts`);
}

export function editStoryDraft(
  projectId: string,
  draftId: string,
  payload: EditDraftPayload,
): Promise<StoryDraft> {
  return apiRequest<StoryDraft>(`${basePath(projectId)}/drafts/${draftId}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function confirmStoryDraft(
  projectId: string,
  draftId: string,
  duplicateOverride = false,
): Promise<DraftStatusActionResponse> {
  return apiRequest<DraftStatusActionResponse>(`${basePath(projectId)}/drafts/${draftId}/confirm`, {
    method: 'POST',
    body: { duplicate_override: duplicateOverride },
  });
}

export function discardStoryDraft(
  projectId: string,
  draftId: string,
): Promise<DraftStatusActionResponse> {
  return apiRequest<DraftStatusActionResponse>(`${basePath(projectId)}/drafts/${draftId}/discard`, {
    method: 'POST',
  });
}

export function cloneStoryDraft(projectId: string, draftId: string): Promise<StoryDraft> {
  return apiRequest<StoryDraft>(`${basePath(projectId)}/drafts/${draftId}/clone`, {
    method: 'POST',
  });
}

export function getDraftHistory(
  projectId: string,
  draftId: string,
): Promise<DraftHistoryListResponse> {
  return apiRequest<DraftHistoryListResponse>(`${basePath(projectId)}/drafts/${draftId}/history`);
}

export function suggestDraftPlacement(
  projectId: string,
  draftId: string,
): Promise<PlacementSuggestion> {
  return apiRequest<PlacementSuggestion>(`${basePath(projectId)}/drafts/${draftId}/placement`);
}

export function importConfirmedDrafts(
  projectId: string,
  draftIds: string[],
  idempotencyKey: string,
): Promise<ImportDraftsResponse> {
  return apiRequest<ImportDraftsResponse>(`${basePath(projectId)}/drafts/import`, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: { draft_ids: draftIds },
    timeoutMs: 60_000,
  });
}

export async function exportDraftMarkdown(
  projectId: string,
  draftId: string,
): Promise<{ markdown: string; filename: string }> {
  let response: Response;
  try {
    response = await fetch(`${env.apiBaseUrl}${basePath(projectId)}/drafts/${draftId}/markdown`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: { Accept: 'text/markdown' },
    });
  } catch {
    throw new NetworkError();
  }
  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const parsed = parseErrorBody(payload);
    throw new ApiError(
      response.status,
      parsed ?? { code: 'UNEXPECTED_RESPONSE', message: '', fields: {} },
    );
  }
  const markdown = await response.text();
  const disp = response.headers.get('content-disposition') ?? '';
  const match = /filename="([^"]+)"/.exec(disp);
  const filename = match?.[1] ?? `borrador-${draftId.slice(0, 8)}.md`;
  return { markdown, filename };
}
