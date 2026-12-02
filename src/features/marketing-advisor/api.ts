import { env } from '@/config/env';
import { apiFormRequest, apiRequest } from '@/lib/api/client';
import { ApiError, NetworkError, parseErrorBody } from '@/lib/api/errors';
import type {
  AcknowledgeComplianceResponse,
  AnalyzeAssetsResponse,
  CompletedFeatureListResponse,
  ConfirmContextResponse,
  ContextPreviewResponse,
  CreateMarketingQueryResponse,
  DeleteMarketingQueryResponse,
  GenerateSuggestionResponse,
  MarketingHistoryListResponse,
  MarketingLanguage,
  MarketingMode,
  MarketingQueryDetailResponse,
} from './types';

function basePath(projectId: string): string {
  return `/projects/${projectId}/marketing`;
}

/** Resolve backend-returned signed URLs without duplicating `/api/v1`. */
export function resolveSignedMediaUrl(rawUrl: string): string {
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  if (rawUrl.startsWith('/api/v1/')) {
    return `${env.apiBaseUrl}${rawUrl.slice('/api/v1'.length)}`;
  }
  return `${env.apiBaseUrl}${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`;
}

export interface ListHistoryFilters {
  authorId?: string;
  language?: MarketingLanguage | '';
  status?: string;
  page?: number;
  pageSize?: number;
}

export function listMarketingHistory(
  projectId: string,
  filters: ListHistoryFilters = {},
): Promise<MarketingHistoryListResponse> {
  const params = new URLSearchParams();
  if (filters.authorId) params.set('author_id', filters.authorId);
  if (filters.language) params.set('language', filters.language);
  if (filters.status) params.set('status', filters.status);
  params.set('page', String(filters.page ?? 1));
  params.set('page_size', String(filters.pageSize ?? 20));
  return apiRequest<MarketingHistoryListResponse>(
    `${basePath(projectId)}/queries?${params.toString()}`,
  );
}

export function getMarketingQuery(
  projectId: string,
  queryId: string,
): Promise<MarketingQueryDetailResponse> {
  return apiRequest<MarketingQueryDetailResponse>(`${basePath(projectId)}/queries/${queryId}`);
}

export function createMarketingQuery(
  projectId: string,
  payload: {
    files: File[];
    brief: string;
    mode: MarketingMode;
    language: MarketingLanguage;
    confirmedSensitiveCheck: boolean;
  },
): Promise<CreateMarketingQueryResponse> {
  const formData = new FormData();
  for (const file of payload.files) {
    formData.append('files', file);
  }
  formData.append('brief', payload.brief.trim());
  formData.append('mode', payload.mode);
  formData.append('language', payload.language);
  formData.append('confirmed_sensitive_check', payload.confirmedSensitiveCheck ? 'true' : 'false');
  return apiFormRequest<CreateMarketingQueryResponse>(`${basePath(projectId)}/queries`, {
    method: 'POST',
    formData,
    timeoutMs: 90_000,
  });
}

export function deleteMarketingQuery(
  projectId: string,
  queryId: string,
): Promise<DeleteMarketingQueryResponse> {
  return apiRequest<DeleteMarketingQueryResponse>(`${basePath(projectId)}/queries/${queryId}`, {
    method: 'DELETE',
  });
}

export function listCompletedFeatures(projectId: string): Promise<CompletedFeatureListResponse> {
  return apiRequest<CompletedFeatureListResponse>(`${basePath(projectId)}/completed-features`);
}

export function previewContextSnapshot(
  projectId: string,
  queryId: string,
  storyIds: string[],
): Promise<ContextPreviewResponse> {
  return apiRequest<ContextPreviewResponse>(
    `${basePath(projectId)}/queries/${queryId}/context/preview`,
    {
      method: 'POST',
      body: { story_ids: storyIds },
    },
  );
}

export function confirmContextSnapshot(
  projectId: string,
  queryId: string,
  storyIds: string[],
): Promise<ConfirmContextResponse> {
  return apiRequest<ConfirmContextResponse>(
    `${basePath(projectId)}/queries/${queryId}/context/confirm`,
    {
      method: 'POST',
      body: { story_ids: storyIds },
    },
  );
}

export function analyzeMarketingAssets(
  projectId: string,
  queryId: string,
): Promise<AnalyzeAssetsResponse> {
  return apiRequest<AnalyzeAssetsResponse>(
    `${basePath(projectId)}/queries/${queryId}/analyze-assets`,
    {
      method: 'POST',
      body: {},
      timeoutMs: 120_000,
    },
  );
}

export function generateMarketingSuggestion(
  projectId: string,
  queryId: string,
  options: {
    language: MarketingLanguage;
    includeReferences: boolean;
    productType?: string;
    sector?: string;
  },
): Promise<GenerateSuggestionResponse> {
  return apiRequest<GenerateSuggestionResponse>(
    `${basePath(projectId)}/queries/${queryId}/suggest`,
    {
      method: 'POST',
      body: {
        language: options.language,
        include_references: options.includeReferences,
        product_type: options.productType ?? '',
        sector: options.sector ?? '',
      },
      timeoutMs: 120_000,
    },
  );
}

export function acknowledgeCompliance(
  projectId: string,
  queryId: string,
): Promise<AcknowledgeComplianceResponse> {
  return apiRequest<AcknowledgeComplianceResponse>(
    `${basePath(projectId)}/queries/${queryId}/acknowledge`,
    {
      method: 'POST',
      body: { confirmed: true },
    },
  );
}

export async function fetchMarketingMarkdown(
  projectId: string,
  queryId: string,
): Promise<{ markdown: string; filename: string }> {
  const url = `${env.apiBaseUrl}${basePath(projectId)}/queries/${queryId}/markdown`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'text/markdown, application/json' },
    });
  } catch (err) {
    throw new NetworkError(
      err instanceof Error ? err.message : 'No fue posible conectar con el servidor.',
    );
  }

  if (!res.ok) {
    let payload: unknown = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
    const parsed = parseErrorBody(payload);
    throw new ApiError(
      res.status,
      parsed ?? { code: 'UNEXPECTED_RESPONSE', message: '', fields: {} },
    );
  }

  const markdown = await res.text();
  const disposition = res.headers.get('Content-Disposition') ?? '';
  const match = /filename="([^"]+)"/i.exec(disposition);
  const filename = match?.[1] ?? `marketing-${queryId.slice(0, 8)}.md`;
  return { markdown, filename };
}
