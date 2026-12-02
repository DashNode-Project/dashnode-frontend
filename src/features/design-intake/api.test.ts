import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError } from '@/lib/api/errors';
import {
  cloneStoryDraft,
  confirmStoryDraft,
  discardStoryDraft,
  editStoryDraft,
  exportDraftMarkdown,
  generateStoryDrafts,
  getDesignAnalysis,
  getDraftHistory,
  importConfirmedDrafts,
  listDesignUploads,
  listStoryDrafts,
  rejectDesignAnalysis,
  resolveSignedMediaUrl,
  startDesignAnalysis,
  suggestDraftPlacement,
  uploadDesignImages,
  validateDesignAnalysis,
} from './api';

describe('design-intake API client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves signed media URLs without duplicating /api/v1', () => {
    expect(resolveSignedMediaUrl('https://cdn.example.com/a.png')).toBe(
      'https://cdn.example.com/a.png',
    );
    expect(resolveSignedMediaUrl('/api/v1/projects/p1/design-intake/images/i1/content?sig=1')).toBe(
      '/api/v1/projects/p1/design-intake/images/i1/content?sig=1',
    );
    expect(resolveSignedMediaUrl('/projects/p1/design-intake/images/i1/content')).toBe(
      '/api/v1/projects/p1/design-intake/images/i1/content',
    );
    expect(resolveSignedMediaUrl('projects/p1/design-intake/images/i1/content')).toBe(
      '/api/v1/projects/p1/design-intake/images/i1/content',
    );
  });

  it('calls all upload, analysis, validation, draft, placement, and import endpoints', async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await listDesignUploads('p1');
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/v1/projects/p1/design-intake/uploads');

    const f = new File([new Uint8Array([1, 2, 3])], 'mockup.png', { type: 'image/png' });
    await uploadDesignImages('p1', [f], 'Mi diseño', true);
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/v1/projects/p1/design-intake/uploads');
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('POST');

    await uploadDesignImages('p1', [f], '   ', false);
    expect(fetchMock.mock.calls[2]?.[0]).toBe('/api/v1/projects/p1/design-intake/uploads');

    await startDesignAnalysis('p1', 'u1', true);
    expect(fetchMock.mock.calls[3]?.[0]).toBe(
      '/api/v1/projects/p1/design-intake/uploads/u1/analyses',
    );

    await getDesignAnalysis('p1', 'a1');
    await validateDesignAnalysis('p1', 'a1');
    await rejectDesignAnalysis('p1', 'a1');
    await generateStoryDrafts('p1', 'a1');
    await listStoryDrafts('p1', 'a1');
    await editStoryDraft('p1', 'd1', { version: 1, title: 'Nuevo título' });
    await confirmStoryDraft('p1', 'd1', true);
    await discardStoryDraft('p1', 'd1');
    await cloneStoryDraft('p1', 'd1');
    await getDraftHistory('p1', 'd1');
    await suggestDraftPlacement('p1', 'd1');

    await importConfirmedDrafts('p1', ['d1'], 'idem-123');
    const importCall = fetchMock.mock.calls[15];
    expect(importCall?.[0]).toBe('/api/v1/projects/p1/design-intake/drafts/import');
    expect((importCall?.[1]?.headers as Record<string, string>)['Idempotency-Key']).toBe(
      'idem-123',
    );
  });

  it('downloads Markdown attachment from /markdown endpoint and handles fallback filename', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response('# Historia\n### Criterios de Aceptación\n', {
            status: 200,
            headers: {
              'Content-Type': 'text/markdown; charset=utf-8',
              'Content-Disposition': 'attachment; filename="HU_DN_01_1.md"',
            },
          }),
        )
        .mockResolvedValueOnce(
          new Response('# Historia 2\n', {
            status: 200,
            headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
          }),
        ),
    );
    const result = await exportDraftMarkdown('p1', 'd1');
    expect(result.filename).toBe('HU_DN_01_1.md');
    expect(result.markdown).toContain('### Criterios de Aceptación');

    const fallback = await exportDraftMarkdown('p1', '12345678-abcd');
    expect(fallback.filename).toBe('borrador-12345678.md');
  });

  it('throws ApiError and NetworkError on exportDraftMarkdown failures', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              error: { code: 'DRAFT_NOT_FOUND', message: 'No existe el borrador.', fields: {} },
            }),
            { status: 404, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        .mockResolvedValueOnce(new Response('bad-gateway', { status: 502 }))
        .mockRejectedValueOnce(new TypeError('Failed to fetch')),
    );

    await expect(exportDraftMarkdown('p1', 'missing')).rejects.toBeInstanceOf(ApiError);
    await expect(exportDraftMarkdown('p1', 'bad')).rejects.toBeInstanceOf(ApiError);
    await expect(exportDraftMarkdown('p1', 'offline')).rejects.toBeInstanceOf(NetworkError);
  });
});
