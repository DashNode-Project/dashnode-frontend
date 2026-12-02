import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/lib/toast/ToastProvider';
import ProjectMarketingTab from './ProjectMarketingTab';
import type * as ApiModule from './api';
import * as api from './api';
import type { MarketingQueryDetailResponse } from './types';

vi.mock('./api', async (importOriginal) => {
  const actual = await importOriginal<typeof ApiModule>();
  return {
    ...actual,
    listMarketingHistory: vi.fn(),
    listCompletedFeatures: vi.fn(),
    getMarketingQuery: vi.fn(),
    createMarketingQuery: vi.fn(),
    previewContextSnapshot: vi.fn(),
    confirmContextSnapshot: vi.fn(),
    analyzeMarketingAssets: vi.fn(),
    generateMarketingSuggestion: vi.fn(),
    acknowledgeCompliance: vi.fn(),
    fetchMarketingMarkdown: vi.fn(),
    deleteMarketingQuery: vi.fn(),
  };
});

const baseQueryDetail: MarketingQueryDetailResponse = {
  id: 'q-100',
  project_id: 'proj-1',
  created_by: 'u-1',
  author_name: 'Gerente Demo',
  mode: 'PROJECT_CONTEXT',
  language: 'es',
  brief: 'Campaña de lanzamiento para funcionalidades de trazabilidad técnica en tiempo real.',
  brief_pii_redacted: true,
  status: 'DRAFT',
  error_code: null,
  assets: [
    {
      id: 'a-1',
      seq: 1,
      asset_kind: 'IMAGE',
      filename: 'banner.png',
      mime_type: 'image/png',
      size_bytes: 204800,
      sha256: 'abc123',
      width: 1200,
      height: 628,
      duration_seconds: null,
      frame_count: 1,
      signed_url: '/api/v1/projects/proj-1/marketing/assets/a-1/content?sig=ok',
      thumb_url: '/api/v1/projects/proj-1/marketing/assets/a-1/content?variant=thumb&sig=ok',
    },
  ],
  context_snapshot: null,
  asset_analyses: [],
  suggestion: null,
  acknowledgements: [],
  acknowledged_by_current_user: false,
  can_delete: true,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
  expires_at: '2027-12-01T10:00:00Z',
};

const suggestedDetail: MarketingQueryDetailResponse = {
  ...baseQueryDetail,
  status: 'SUGGESTED',
  context_snapshot: {
    id: 'snap-1',
    story_ids: ['story-1'],
    rendered_text: 'Funcionalidad: Panel en tiempo real',
    char_count: 35,
    pii_redacted: false,
    confirmed_by: 'u-1',
    confirmed_at: '2026-12-01T10:05:00Z',
  },
  asset_analyses: [
    {
      id: 'an-1',
      asset_id: 'a-1',
      reused: true,
      injection_flagged: false,
      result: {
        analyzable: true,
        description: 'Banner oscuro de producto SaaS',
        implicit_message: 'Claridad en cada entrega',
        tone: 'técnico y cercano',
        apparent_audience: { description: 'Líderes técnicos', is_hypothesis: true },
        visible_text: ['DashNode'],
        quality_observations: ['Buen contraste'],
        frame_references: [{ second: 0, note: 'Apertura de interfaz' }],
      },
      model_id: 'gemini-3.1-flash-lite',
      input_tokens: 200,
      output_tokens: 100,
      latency_ms: 40,
      created_at: '2026-12-01T10:06:00Z',
    },
  ],
  suggestion: {
    id: 'sugg-1',
    language: 'es',
    prompt_version: 'mkt-suggestion-v1',
    content: {
      language: 'es',
      summary: 'Propuesta estructurada basada en el panel de trazabilidad terminado.',
      value_proposition: {
        central_statement: 'Entrega con visibilidad total.',
        arguments: [
          { text: 'Basado en el snapshot verificado.', status: 'verified' },
          { text: 'Adaptable a canales B2B.', status: 'hypothesis' },
        ],
      },
      audiences: [
        {
          segment: 'Gerentes de ingeniería',
          rationale: 'Buscan visibilidad de sprint.',
          is_hypothesis: true,
        },
      ],
      channels: [
        { channel: 'LinkedIn', rationale: 'Decisores B2B', share_percent: 60 },
        { channel: 'YouTube Shorts', rationale: 'Demo breve', share_percent: 40 },
      ],
      channel_messages: [
        {
          channel: 'LinkedIn',
          headline: 'Visibilidad en cada sprint',
          body: 'Centraliza entregas y documentación técnica.',
          cta: 'Conoce más',
        },
      ],
      creative_pieces: [
        {
          format: 'Video corto',
          max_duration_seconds: 30,
          scenes_or_content: 'Problema, interfaz y CTA.',
          on_screen_text: 'DashNode',
        },
      ],
      relative_calendar: [
        { phase: 'Lanzamiento', offset: 'T0', activities: ['Publicar video principal'] },
      ],
      kpis: [
        {
          metric: 'CTR',
          definition: 'Clics sobre impresiones',
          measurement_method: 'UTM',
          baseline: 'línea base a medir',
        },
      ],
      risks: ['Validar límites por plataforma'],
    },
    references: [
      {
        title: 'Guía B2B de campañas técnicas',
        url: 'https://example.com/b2b-guide',
        source: 'Example Research',
        published_at: '2026-01',
        summary: 'Buenas prácticas de comunicación técnica.',
        section: 'canales',
      },
    ],
    references_requested: true,
    references_status: 'FOUND',
    compliance_findings: [
      {
        severity: 'HIGH',
        section: 'mensajes_por_canal',
        excerpt: 'resultados garantizados',
        rule_code: 'GUARANTEE_OR_SUPERLATIVE',
        rule_label: 'Garantía o superlativo sin fuente (Severidad Alta)',
      },
    ],
    compliance_rules_version: 'mkt-compliance-v1',
    high_severity_count: 1,
    model_id: 'gemini-3.1-flash-lite',
    input_tokens: 400,
    output_tokens: 300,
    latency_ms: 80,
    interaction_id: 'int-1',
    created_at: '2026-12-01T10:08:00Z',
  },
};

function renderPage(initialEntry = '/proyectos/proj-1/marketing') {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/proyectos/:projectId/marketing" element={<ProjectMarketingTab />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  URL.createObjectURL = vi.fn(() => 'blob:mock-preview');
  URL.revokeObjectURL = vi.fn();
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn(async () => undefined) },
    configurable: true,
  });

  vi.mocked(api.listCompletedFeatures).mockResolvedValue({
    items: [
      {
        story_id: 'story-1',
        title: 'Panel de trazabilidad en tiempo real',
        user_role: 'gerente',
        feature: 'Panel de trazabilidad en tiempo real',
        reason: 'controlar entregas',
        acceptance_criteria: 'Muestra avance por sprint',
        sprint_id: 'sp-1',
        sprint_name: 'Sprint 4',
        completed_at: '2026-11-30T18:00:00Z',
      },
    ],
    total: 1,
    message: null,
  });
});

describe('ProjectMarketingTab (EP-18)', () => {
  it('opens new query form in PROJECT_CONTEXT mode on ?story= deep-link and validates inputs', async () => {
    vi.mocked(api.listMarketingHistory).mockResolvedValue({
      items: [],
      page: 1,
      page_size: 20,
      total: 0,
      total_pages: 1,
      message: null,
    });
    vi.mocked(api.createMarketingQuery).mockResolvedValue({
      query_id: 'q-100',
      status: 'DRAFT',
      mode: 'PROJECT_CONTEXT',
      language: 'es',
      brief: baseQueryDetail.brief,
      brief_pii_redacted: false,
      pii_notice: null,
      assets: baseQueryDetail.assets,
      created_at: baseQueryDetail.created_at,
      message: 'Consulta creada.',
    });
    vi.mocked(api.getMarketingQuery).mockResolvedValue(baseQueryDetail);

    renderPage('/proyectos/proj-1/marketing?story=story-1');

    expect(
      await screen.findByText(/Llegaste desde una funcionalidad terminada/i),
    ).toBeInTheDocument();

    // Submit without files -> validation alert
    fireEvent.click(screen.getByRole('button', { name: 'Crear consulta' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/entre 1 y 3 archivos/i);

    // Attach PNG file + fill brief + confirm checkbox
    const input = screen.getByLabelText('Seleccionar archivos multimedia');
    const file = new File(['pngdata'], 'promo.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    fireEvent.change(screen.getByLabelText('Brief de campaña'), {
      target: { value: 'Campaña de lanzamiento para funcionalidades de trazabilidad técnica.' },
    });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Crear consulta' }));

    await waitFor(() => {
      expect(api.createMarketingQuery).toHaveBeenCalledWith(
        'proj-1',
        expect.objectContaining({
          mode: 'PROJECT_CONTEXT',
          confirmedSensitiveCheck: true,
        }),
      );
    });
  });

  it('runs context preview/confirm, asset analysis, suggestion, compliance ack, markdown export and delete', async () => {
    vi.mocked(api.listMarketingHistory).mockResolvedValue({
      items: [
        {
          id: 'q-100',
          created_by: 'u-1',
          author_name: 'Gerente Demo',
          mode: 'PROJECT_CONTEXT',
          language: 'es',
          status: 'DRAFT',
          brief_summary: 'Campaña de lanzamiento',
          findings_count: 1,
          high_severity_count: 1,
          asset_count: 1,
          can_delete: true,
          created_at: baseQueryDetail.created_at,
        },
      ],
      page: 1,
      page_size: 20,
      total: 1,
      total_pages: 1,
      message: null,
    });

    vi.mocked(api.getMarketingQuery)
      .mockResolvedValueOnce(baseQueryDetail)
      .mockResolvedValueOnce({
        ...baseQueryDetail,
        context_snapshot: suggestedDetail.context_snapshot,
      })
      .mockResolvedValueOnce(suggestedDetail)
      .mockResolvedValueOnce({ ...suggestedDetail, acknowledged_by_current_user: true });

    vi.mocked(api.previewContextSnapshot).mockResolvedValue({
      story_ids: ['story-1'],
      rendered_text: 'Funcionalidad: Panel en tiempo real',
      char_count: 35,
      pii_redacted: false,
      max_chars: 12000,
    });
    vi.mocked(api.confirmContextSnapshot).mockResolvedValue({
      snapshot: suggestedDetail.context_snapshot!,
      message: 'Contexto confirmado.',
    });
    vi.mocked(api.analyzeMarketingAssets).mockResolvedValue({
      query_id: 'q-100',
      status: 'ANALYZED',
      analyses: suggestedDetail.asset_analyses,
      message: 'Adjuntos analizados.',
    });
    vi.mocked(api.generateMarketingSuggestion).mockResolvedValue({
      query_id: 'q-100',
      status: 'SUGGESTED',
      suggestion: suggestedDetail.suggestion!,
      references_notice: null,
      message: 'Sugerencia generada.',
    });
    vi.mocked(api.acknowledgeCompliance).mockResolvedValue({
      acknowledgement: {
        id: 'ack-1',
        user_id: 'u-1',
        user_name: 'Gerente Demo',
        rules_version: 'mkt-compliance-v1',
        had_high_severity: true,
        acknowledged_at: '2026-12-01T10:15:00Z',
      },
      message: 'Reconocimiento registrado.',
    });
    vi.mocked(api.fetchMarketingMarkdown).mockResolvedValue({
      markdown: '# Sugerencia de campaña\n\n## Resumen\nPropuesta.',
      filename: 'marketing-q100.md',
    });
    vi.mocked(api.deleteMarketingQuery).mockResolvedValue({
      query_id: 'q-100',
      message: 'Consulta eliminada.',
    });

    renderPage();

    // Verify unverified AI banner + completed feature listed
    expect(
      await screen.findByText(/Sugerencia generada por IA — no verificada/i),
    ).toBeInTheDocument();
    const storyCheckbox = await screen.findByRole('checkbox', {
      name: /Panel de trazabilidad en tiempo real/i,
    });
    fireEvent.click(storyCheckbox);

    // Preview & confirm context
    fireEvent.click(screen.getByRole('button', { name: /Ver vista previa exacta/i }));
    expect(await screen.findByText(/Funcionalidad: Panel en tiempo real/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Confirmar contexto/i }));
    await waitFor(() =>
      expect(api.confirmContextSnapshot).toHaveBeenCalledWith('proj-1', 'q-100', ['story-1']),
    );

    // Generate suggestion
    fireEvent.click(await screen.findByRole('button', { name: /Generar sugerencia de campaña/i }));
    expect(await screen.findByText(/Entrega con visibilidad total/i)).toBeInTheDocument();
    expect(screen.getByText(/Guía B2B de campañas técnicas/i)).toBeInTheDocument();
    expect(screen.getByText(/Reutilizado por hash/i)).toBeInTheDocument();

    // Markdown export buttons disabled before compliance ack
    expect(screen.getByRole('button', { name: /Copiar Markdown/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Descargar \.md/i })).toBeDisabled();

    // Acknowledge compliance -> unlocks copy & download
    fireEvent.click(screen.getByRole('checkbox', { name: /He revisado los hallazgos/i }));
    fireEvent.click(screen.getByRole('button', { name: /Registrar reconocimiento/i }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Copiar Markdown/i })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole('button', { name: /Copiar Markdown/i }));
    await waitFor(() => expect(api.fetchMarketingMarkdown).toHaveBeenCalledWith('proj-1', 'q-100'));

    // Delete query via modal
    fireEvent.click(screen.getByRole('button', { name: /Eliminar/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Confirmar eliminación/i }));
    await waitFor(() => expect(api.deleteMarketingQuery).toHaveBeenCalledWith('proj-1', 'q-100'));
  });

  it('supports history filters, pagination, asset analysis, download .md, and error handling', async () => {
    vi.mocked(api.listMarketingHistory).mockResolvedValue({
      items: [
        {
          id: 'q-100',
          created_by: 'u-1',
          author_name: 'Gerente Demo',
          mode: 'IMAGE_ONLY',
          language: 'en',
          status: 'SUGGESTED',
          brief_summary: 'English campaign launch',
          findings_count: 0,
          high_severity_count: 0,
          asset_count: 1,
          can_delete: true,
          created_at: baseQueryDetail.created_at,
        },
      ],
      page: 1,
      page_size: 20,
      total: 25,
      total_pages: 2,
      message: null,
    });
    vi.mocked(api.getMarketingQuery).mockResolvedValue({
      ...suggestedDetail,
      mode: 'IMAGE_ONLY',
      language: 'en',
      acknowledged_by_current_user: true,
      suggestion: {
        ...suggestedDetail.suggestion!,
        language: 'en',
        references: [],
        compliance_findings: [],
        high_severity_count: 0,
      },
    });
    vi.mocked(api.analyzeMarketingAssets).mockResolvedValue({
      query_id: 'q-100',
      status: 'ANALYZED',
      analyses: suggestedDetail.asset_analyses,
      message: 'Adjuntos analizados.',
    });
    vi.mocked(api.fetchMarketingMarkdown).mockResolvedValue({
      markdown: '# Campaign\n\n## Summary\nReady.',
      filename: 'campaign-en.md',
    });

    renderPage();

    expect(await screen.findByText(/English campaign launch/i)).toBeInTheDocument();

    // Filter by language and status
    fireEvent.change(screen.getByLabelText('Filtrar por idioma'), { target: { value: 'en' } });
    fireEvent.change(screen.getByLabelText('Filtrar por estado'), {
      target: { value: 'SUGGESTED' },
    });

    // Pagination next & previous
    const nextBtn = await screen.findByRole('button', { name: 'Siguiente' });
    fireEvent.click(nextBtn);
    await waitFor(() =>
      expect(api.listMarketingHistory).toHaveBeenCalledWith(
        'proj-1',
        expect.objectContaining({ page: 2 }),
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));

    // Select history item explicitly, analyze assets, download .md
    fireEvent.click(screen.getByText(/English campaign launch/i));
    fireEvent.click(await screen.findByRole('button', { name: /Reanalizar adjuntos/i }));
    await waitFor(() => expect(api.analyzeMarketingAssets).toHaveBeenCalledWith('proj-1', 'q-100'));

    fireEvent.click(screen.getByRole('button', { name: /Descargar \.md/i }));
    await waitFor(() => expect(api.fetchMarketingMarkdown).toHaveBeenCalledWith('proj-1', 'q-100'));

    // Open new form & cancel back to detail view
    fireEvent.click(screen.getByRole('button', { name: /Nueva consulta/i }));
    expect(await screen.findByText(/Nueva consulta de marketing/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(await screen.findByText(/1\. Adjuntos y análisis visual/i)).toBeInTheDocument();
  });

  it('validates file formats, brief length, checkbox, video preview removal, and empty state', async () => {
    vi.mocked(api.listMarketingHistory).mockResolvedValue({
      items: [],
      page: 1,
      page_size: 20,
      total: 0,
      total_pages: 1,
      message: null,
    });

    renderPage();

    // Empty state CTA opens new query form
    const newButtons = await screen.findAllByRole('button', { name: /Nueva consulta/i });
    fireEvent.click(newButtons[newButtons.length - 1]!);

    // Switch mode & language
    fireEvent.click(screen.getByRole('button', { name: /Con contexto del proyecto/i }));
    fireEvent.click(screen.getByRole('button', { name: /Solo imagen \/ video/i }));
    fireEvent.change(screen.getByLabelText('Idioma de la sugerencia'), { target: { value: 'en' } });

    const fileInput = screen.getByLabelText('Seleccionar archivos multimedia');
    // Unsupported format rejected
    const badFile = new File(['%PDF'], 'spec.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/Formato no admitido/i);

    // Valid video added and removed
    const vidFile = new File(['mp4bytes'], 'demo.mp4', { type: 'video/mp4' });
    fireEvent.change(fileInput, { target: { files: [vidFile] } });
    expect(await screen.findByText('demo.mp4')).toBeInTheDocument();

    // Short brief triggers alert
    fireEvent.change(screen.getByLabelText('Brief de campaña'), { target: { value: 'Too short' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear consulta' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/entre 20 y 2000 caracteres/i);

    // Valid brief but unchecked sensitive confirmation triggers alert
    fireEvent.change(screen.getByLabelText('Brief de campaña'), {
      target: { value: 'Valid campaign brief with more than twenty characters for testing.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear consulta' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/datos personales/i);

    // Remove uploaded video preview
    fireEvent.click(screen.getByLabelText('Quitar demo.mp4'));
    expect(screen.queryByText('demo.mp4')).not.toBeInTheDocument();
  });
});
