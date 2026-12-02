import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError } from '@/lib/api/errors';
import {
  acknowledgeCompliance,
  analyzeMarketingAssets,
  confirmContextSnapshot,
  createMarketingQuery,
  deleteMarketingQuery,
  fetchMarketingMarkdown,
  generateMarketingSuggestion,
  getMarketingQuery,
  listCompletedFeatures,
  listMarketingHistory,
  previewContextSnapshot,
  resolveSignedMediaUrl,
} from './api';

vi.mock('@/lib/api/client', () => ({
  apiRequest: vi.fn(async (path: string, opts?: unknown) => ({ path, opts })),
  apiFormRequest: vi.fn(async (path: string, opts?: unknown) => ({ path, opts })),
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('marketing-advisor api client', () => {
  it('resolves signed URLs without duplicating /api/v1', () => {
    expect(resolveSignedMediaUrl('https://cdn.example.com/a.png')).toBe(
      'https://cdn.example.com/a.png',
    );
    expect(resolveSignedMediaUrl('/api/v1/projects/p1/marketing/assets/a1/content?sig=x')).toBe(
      '/api/v1/projects/p1/marketing/assets/a1/content?sig=x',
    );
    expect(resolveSignedMediaUrl('/projects/p1/marketing/assets/a1/content')).toBe(
      '/api/v1/projects/p1/marketing/assets/a1/content',
    );
    expect(resolveSignedMediaUrl('projects/p1/marketing/assets/a1/content')).toBe(
      '/api/v1/projects/p1/marketing/assets/a1/content',
    );
  });

  it('calls all marketing endpoints with correct paths and payloads', async () => {
    const h = (await listMarketingHistory('p1', {
      authorId: 'u1',
      language: 'en',
      status: 'SUGGESTED',
      page: 2,
      pageSize: 10,
    })) as unknown as { path: string };
    expect(h.path).toContain('/projects/p1/marketing/queries?');
    expect(h.path).toContain('author_id=u1');
    expect(h.path).toContain('language=en');
    expect(h.path).toContain('status=SUGGESTED');
    expect(h.path).toContain('page=2');

    const d = (await getMarketingQuery('p1', 'q1')) as unknown as { path: string };
    expect(d.path).toBe('/projects/p1/marketing/queries/q1');

    const file = new File(['abc'], 'hero.png', { type: 'image/png' });
    const c = (await createMarketingQuery('p1', {
      files: [file],
      brief: 'Campaña de prueba de al menos veinte caracteres.',
      mode: 'PROJECT_CONTEXT',
      language: 'es',
      confirmedSensitiveCheck: true,
    })) as unknown as { path: string; opts: { method: string; formData: FormData } };
    expect(c.path).toBe('/projects/p1/marketing/queries');
    expect(c.opts.method).toBe('POST');
    expect(c.opts.formData.get('confirmed_sensitive_check')).toBe('true');

    const del = (await deleteMarketingQuery('p1', 'q1')) as unknown as {
      path: string;
      opts: { method: string };
    };
    expect(del.path).toBe('/projects/p1/marketing/queries/q1');
    expect(del.opts.method).toBe('DELETE');

    const cf = (await listCompletedFeatures('p1')) as unknown as { path: string };
    expect(cf.path).toBe('/projects/p1/marketing/completed-features');

    const prev = (await previewContextSnapshot('p1', 'q1', ['s1'])) as unknown as {
      path: string;
    };
    expect(prev.path).toBe('/projects/p1/marketing/queries/q1/context/preview');

    const conf = (await confirmContextSnapshot('p1', 'q1', ['s1'])) as unknown as {
      path: string;
    };
    expect(conf.path).toBe('/projects/p1/marketing/queries/q1/context/confirm');

    const an = (await analyzeMarketingAssets('p1', 'q1')) as unknown as { path: string };
    expect(an.path).toBe('/projects/p1/marketing/queries/q1/analyze-assets');

    const sg = (await generateMarketingSuggestion('p1', 'q1', {
      language: 'en',
      includeReferences: true,
      productType: 'SaaS',
      sector: 'B2B',
    })) as unknown as { path: string };
    expect(sg.path).toBe('/projects/p1/marketing/queries/q1/suggest');

    const ack = (await acknowledgeCompliance('p1', 'q1')) as unknown as { path: string };
    expect(ack.path).toBe('/projects/p1/marketing/queries/q1/acknowledge');
  });

  it('fetches markdown export and handles error and network failures', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('# Campaign\n\n## Summary\nHello', {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown',
          'Content-Disposition': 'attachment; filename="campaign-q1.md"',
        },
      }),
    );

    const ok = await fetchMarketingMarkdown('p1', 'q1');
    expect(ok.filename).toBe('campaign-q1.md');
    expect(ok.markdown).toContain('## Summary');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: { code: 'COMPLIANCE_ACK_REQUIRED', message: 'Debe reconocer cumplimiento.' },
        }),
        { status: 409, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    await expect(fetchMarketingMarkdown('p1', 'q1')).rejects.toBeInstanceOf(ApiError);

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('offline'));
    await expect(fetchMarketingMarkdown('p1', 'q1')).rejects.toBeInstanceOf(NetworkError);
  });
});
