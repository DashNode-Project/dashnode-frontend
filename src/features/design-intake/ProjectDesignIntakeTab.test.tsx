import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/errors';
import { ToastProvider } from '@/lib/toast/ToastProvider';
import { ProjectWorkspaceProvider } from '@/features/projects/ProjectWorkspaceContext';
import * as designApi from './api';
import { DESIGN_INTAKE_MESSAGES } from './messages';
import ProjectDesignIntakeTab from './ProjectDesignIntakeTab';
import type { DesignAnalysisDetail, PlacementSuggestion, StoryDraft } from './types';

vi.mock('./api', async (importOriginal) => {
  const actual = await importOriginal<typeof designApi>();
  return {
    ...actual,
    listDesignUploads: vi.fn(),
    uploadDesignImages: vi.fn(),
    startDesignAnalysis: vi.fn(),
    getDesignAnalysis: vi.fn(),
    validateDesignAnalysis: vi.fn(),
    rejectDesignAnalysis: vi.fn(),
    generateStoryDrafts: vi.fn(),
    listStoryDrafts: vi.fn(),
    editStoryDraft: vi.fn(),
    confirmStoryDraft: vi.fn(),
    discardStoryDraft: vi.fn(),
    cloneStoryDraft: vi.fn(),
    getDraftHistory: vi.fn(),
    suggestDraftPlacement: vi.fn(),
    importConfirmedDrafts: vi.fn(),
    exportDraftMarkdown: vi.fn(),
  };
});

const mockAuthState = {
  user: {
    id: 'mgr-1',
    email: 'mgr@dashnode.io',
    name: 'Gerente Demo',
    role: 'manager' as 'admin' | 'manager' | 'developer',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
};

vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

const sampleProject = {
  id: 'p1',
  name: 'Proyecto EP17',
  description: 'Demo',
  owner_id: 'admin-1',
  manager_id: 'mgr-1',
  priority: 'alta' as const,
  tech_stack: [],
  meeting_link: null,
  status: 'activo' as const,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const sampleAnalysis: DesignAnalysisDetail = {
  analysis_id: 'an-1',
  upload_id: 'up-1',
  project_id: 'p1',
  requested_by: 'mgr-1',
  status: 'DONE',
  progress_stage: null,
  validation_status: 'VALIDATED',
  validated_by: 'mgr-1',
  validated_at: '2026-12-01T10:00:00Z',
  reuse_key: 'a'.repeat(64),
  prompt_version: 'dis-analysis-v1',
  schema_version: 'dis-analysis-v1',
  result: {
    is_ui: true,
    screens: [
      {
        screen_id: 'screen:login',
        name: 'Inicio de sesión',
        purpose: 'Autenticación de usuarios registrados',
        image_seq: 1,
        components: [
          {
            component_id: 'component:input-email',
            kind: 'input',
            label: 'Correo electrónico',
            required_field: true,
            data_type: 'email',
          },
          {
            component_id: 'component:input-note',
            kind: 'input',
            label: 'Nota opcional',
            required_field: false,
            data_type: 'text',
          },
          {
            component_id: 'component:btn-login',
            kind: 'button',
            label: 'Iniciar sesión',
            required_field: null,
            data_type: null,
          },
        ],
        states: ['empty', 'error', 'loading', 'success', 'disabled'],
      },
      {
        screen_id: 'screen:home',
        name: 'Panel principal',
        purpose: 'Resumen de proyectos',
        image_seq: 2,
        components: [],
        states: [],
      },
    ],
    flows: [{ from: 'screen:login', to: 'screen:home', trigger: 'Iniciar sesión' }],
    questions: ['¿Máximo de intentos fallidos?'],
    assumptions: ['Autenticación por cookie HttpOnly'],
    accessibility_observations: ['Verificar contraste del texto de error.'],
  },
  error_code: null,
  error_message: null,
  interaction_id: 'int-1',
  injection_flagged: false,
  input_tokens: 200,
  output_tokens: 150,
  latency_ms: 420,
  model_id: 'gemini-3.1-flash-lite',
  created_at: '2026-12-01T10:00:00Z',
  images: [
    {
      id: 'img-1',
      seq: 1,
      width: 1280,
      height: 720,
      mime_type: 'image/png',
      size_bytes: 2048,
      sha256: 'b'.repeat(64),
      signed_url: '/api/v1/projects/p1/design-intake/images/img-1/content?sig=1',
      thumb_url: '/api/v1/projects/p1/design-intake/images/img-1/content?variant=thumb&sig=1',
    },
  ],
};

const sampleDraft: StoryDraft = {
  id: 'dr-1',
  analysis_id: 'an-1',
  project_id: 'p1',
  created_by: 'mgr-1',
  position: 1,
  status: 'DRAFT',
  version: 1,
  content: {
    title: 'Autenticación desde pantalla de inicio',
    role: 'usuario registrado',
    feature: 'iniciar sesión con correo y contraseña',
    reason: 'acceder a los proyectos asignados',
    criteria: [
      {
        id: 'c1',
        where: 'Pantalla Inicio de sesión',
        fields: 'Correo y contraseña',
        validation: 'Formato válido',
        restriction: 'Cuenta activa',
        success: 'Accede al tablero',
        failure: 'Credenciales inválidas',
        technical_failure: 'No fue posible completar la operación. Intente nuevamente.',
        source_ref: 'screen:login/component:btn-login',
        inferred: false,
        origin: 'design',
      },
      {
        id: 'c2',
        where: 'Sesión',
        fields: 'Cookie',
        validation: 'TTL 8h',
        restriction: 'HttpOnly',
        success: 'Persiste al recargar',
        failure: 'Expira sesión',
        technical_failure: 'No fue posible completar la operación. Intente nuevamente.',
        source_ref: null,
        inferred: true,
        origin: 'inferred',
      },
    ],
    tech_spec: {
      model: 'Tabla sessions',
      api_contract: 'POST /api/v1/auth/login',
      ui_ux: 'Formulario centrado',
      edge_cases: 'Bloqueo tras 5 intentos',
    },
    dor: ['Mockup validado'],
    dod: ['Pruebas pasando'],
    tasks: [
      { title: 'Implementar formulario de login', type: 'Frontend', source_ref: 'screen:login' },
      { title: 'Implementar endpoint login', type: 'Backend', source_ref: 'screen:login' },
    ],
    estimate: { points: 5, rationale: 'Dos campos y validaciones', split_warning: false },
    moscow: 'Must have',
    assumptions: ['Cookie HttpOnly'],
    open_questions: ['¿TTL de sesión?'],
  },
  original_content: {
    title: 'Autenticación desde pantalla de inicio',
    role: 'usuario registrado',
    feature: 'iniciar sesión con correo y contraseña',
    reason: 'acceder a los proyectos asignados',
    criteria: [],
    tech_spec: { model: '', api_contract: '', ui_ux: '', edge_cases: '' },
    dor: [],
    dod: [],
    tasks: [],
    estimate: { points: 5, rationale: 'Dos campos', split_warning: false },
    moscow: 'Must have',
    assumptions: [],
    open_questions: [],
  },
  edited_fields: ['title', 'role', 'estimate', 'moscow', 'criteria', 'tasks'],
  trace_status: 'OK',
  suggested_epic_id: null,
  suggested_epic_name: 'Autenticación',
  suggested_sprint_id: null,
  placement_reason: 'Se propone crear nueva épica.',
  duplicate_candidates: [],
  duplicate_override: false,
  blocked_by_duplicate: false,
  imported_story_id: null,
  imported_story_code: null,
  created_at: '2026-12-01T10:05:00Z',
  updated_at: '2026-12-01T10:05:00Z',
};

const samplePlacement: PlacementSuggestion = {
  draft_id: 'dr-1',
  epic: { id: null, name: 'Autenticación', is_new: true },
  sprint: { id: 'sp-1', name: 'Sprint 10', status: 'ACTIVE' },
  duplicates: [],
  reason: 'Se propone crear nueva épica y asignar al sprint activo.',
  blocked_by_duplicate: false,
  message: 'Ubicación sugerida. Puede cambiarla antes de confirmar.',
};

const sampleUploadListItem = {
  upload_id: 'up-1',
  title: 'Login Mockup',
  status: 'ANALYZED',
  image_count: 1,
  images: [],
  latest_analysis_id: 'an-1',
  latest_analysis_status: 'DONE',
  latest_validation_status: 'VALIDATED',
  created_at: '2026-12-01T10:00:00Z',
  expires_at: '2026-12-31T10:00:00Z',
};

function renderPage(canManage = true) {
  return render(
    <MemoryRouter initialEntries={['/proyectos/p1/diseno-historias']}>
      <ToastProvider>
        <ProjectWorkspaceProvider
          value={{ project: sampleProject, reload: vi.fn(), canManage, isAdmin: false }}
        >
          <Routes>
            <Route
              path="/proyectos/:projectId/diseno-historias"
              element={<ProjectDesignIntakeTab />}
            />
          </Routes>
        </ProjectWorkspaceProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('ProjectDesignIntakeTab (EP-17 HU_DN_10_134..139)', () => {
  let createObjectUrlMock: ReturnType<typeof vi.fn>;
  let revokeObjectUrlMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState.user.role = 'manager';
    let urlCounter = 0;
    createObjectUrlMock = vi.fn(() => `blob:mock-preview-${++urlCounter}`);
    revokeObjectUrlMock = vi.fn();
    vi.stubGlobal('URL', {
      createObjectURL: createObjectUrlMock,
      revokeObjectURL: revokeObjectUrlMock,
    });
    vi.mocked(designApi.listDesignUploads).mockResolvedValue({ items: [] });
    vi.mocked(designApi.getDesignAnalysis).mockResolvedValue(sampleAnalysis);
    vi.mocked(designApi.listStoryDrafts).mockResolvedValue({
      analysis_id: 'an-1',
      items: [],
      trace_coverage_percent: 100,
      confirmed_count: 0,
      total_count: 0,
    });
    vi.mocked(designApi.suggestDraftPlacement).mockResolvedValue(samplePlacement);
  });

  it('validates upload panel rules, preserves blob URLs on reorder, and submits upload + analysis', async () => {
    const user = userEvent.setup();
    vi.mocked(designApi.uploadDesignImages).mockResolvedValue({
      upload_id: 'up-new',
      title: 'Flujo Auth',
      status: 'UPLOADED',
      images: [],
      created_at: '2026-12-01T10:00:00Z',
      expires_at: '2026-12-31T10:00:00Z',
      message: 'Diseño cargado correctamente.',
    });
    vi.mocked(designApi.startDesignAnalysis).mockResolvedValue({
      analysis_id: 'an-new',
      upload_id: 'up-new',
      status: 'DONE',
      reused: false,
      message: 'Análisis iniciado.',
    });

    const { unmount } = renderPage();
    await user.click(
      await screen.findByRole('button', { name: DESIGN_INTAKE_MESSAGES.uploadButton }),
    );

    // Submitting with 0 images shows minImagesRequired
    await user.click(screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.uploadAndAnalyze }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      DESIGN_INTAKE_MESSAGES.minImagesRequired,
    );

    const fileInput = screen.getByLabelText(/Seleccionar imágenes de interfaz/i);

    // Unsupported format
    const badFile = new File(['hello'], 'doc.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      DESIGN_INTAKE_MESSAGES.unsupportedFormat,
    );

    // Oversized file (> 5MB)
    const hugeFile = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'huge.png', {
      type: 'image/png',
    });
    fireEvent.change(fileInput, { target: { files: [hugeFile] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(DESIGN_INTAKE_MESSAGES.fileTooLarge);

    // > 8 images rejected
    const nineFiles = Array.from(
      { length: 9 },
      (_, i) => new File([new Uint8Array([137, 80])], `p${i}.png`, { type: 'image/png' }),
    );
    fireEvent.change(fileInput, { target: { files: nineFiles } });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      DESIGN_INTAKE_MESSAGES.tooManyImages,
    );

    // Upload 2 valid images
    const f1 = new File([new Uint8Array([137, 80, 78, 71])], 'pantalla-1.png', {
      type: 'image/png',
    });
    const f2 = new File([new Uint8Array([137, 80, 78, 71])], 'pantalla-2.png', {
      type: 'image/png',
    });
    await user.upload(fileInput, [f1, f2]);

    // Reorder via Alt+ArrowDown and verify existing blob URLs are NOT revoked
    const reorderBtn = screen.getByRole('button', { name: /Reordenar imagen 1: pantalla-1\.png/i });
    fireEvent.keyDown(reorderBtn, { key: 'ArrowDown', altKey: true });
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('pantalla-2.png');
    expect(revokeObjectUrlMock).not.toHaveBeenCalled();

    // Move back via Alt+ArrowUp, arrow buttons, and drag/drop
    const secondReorderBtn = screen.getByRole('button', {
      name: /Reordenar imagen 2: pantalla-1\.png/i,
    });
    fireEvent.keyDown(secondReorderBtn, { key: 'ArrowUp', altKey: true });
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('pantalla-1.png');

    await user.click(screen.getByRole('button', { name: 'Mover imagen 1 hacia abajo' }));
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('pantalla-2.png');
    await user.click(screen.getByRole('button', { name: 'Mover imagen 2 hacia arriba' }));
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('pantalla-1.png');

    const items = screen.getAllByRole('listitem');
    fireEvent.dragStart(items[0]!);
    fireEvent.dragOver(items[1]!);
    fireEvent.drop(items[1]!);
    fireEvent.dragEnd(items[0]!);
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('pantalla-2.png');

    // Remove item 2 revokes ONLY that single blob URL
    await user.click(screen.getByRole('button', { name: 'Quitar imagen 2' }));
    expect(revokeObjectUrlMock).toHaveBeenCalledTimes(1);

    // Without checkbox -> sensitiveCheckRequired
    await user.click(screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.uploadAndAnalyze }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      DESIGN_INTAKE_MESSAGES.sensitiveCheckRequired,
    );

    // Fill title + check checkbox + submit
    await user.type(screen.getByLabelText(/Título de la carga/i), 'Flujo Auth');
    await user.click(screen.getByLabelText(DESIGN_INTAKE_MESSAGES.sensitiveCheckLabel));
    await user.click(screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.uploadAndAnalyze }));

    await waitFor(() =>
      expect(designApi.uploadDesignImages).toHaveBeenCalledWith('p1', [f2], 'Flujo Auth', true),
    );
    await waitFor(() =>
      expect(designApi.startDesignAnalysis).toHaveBeenCalledWith('p1', 'up-new', false),
    );

    unmount();
    expect(revokeObjectUrlMock).toHaveBeenCalledTimes(2);
  });

  it('handles unanalyzed upload trigger, FAILED retry, validation/rejection, DIS-11 flag, and draft generation', async () => {
    const user = userEvent.setup();
    vi.mocked(designApi.listDesignUploads).mockResolvedValue({
      items: [
        {
          ...sampleUploadListItem,
          upload_id: 'up-raw',
          title: 'Sin analizar aún',
          latest_analysis_id: null,
          latest_analysis_status: null,
          latest_validation_status: null,
        },
        sampleUploadListItem,
      ],
    });
    vi.mocked(designApi.startDesignAnalysis).mockResolvedValue({
      analysis_id: 'an-fail',
      upload_id: 'up-raw',
      status: 'FAILED',
      reused: false,
      message: 'Análisis iniciado.',
    });
    vi.mocked(designApi.getDesignAnalysis)
      .mockResolvedValueOnce({
        ...sampleAnalysis,
        analysis_id: 'an-fail',
        status: 'FAILED',
        result: null,
        error_code: 'NOT_A_UI',
        error_message: 'La imagen no corresponde a una interfaz.',
      })
      .mockResolvedValueOnce({
        ...sampleAnalysis,
        validation_status: 'PENDING_VALIDATION',
        injection_flagged: true,
      })
      .mockResolvedValueOnce({
        ...sampleAnalysis,
        validation_status: 'VALIDATED',
        injection_flagged: true,
      })
      .mockResolvedValueOnce({
        ...sampleAnalysis,
        validation_status: 'REJECTED',
      });
    vi.mocked(designApi.validateDesignAnalysis).mockResolvedValue({
      analysis_id: 'an-1',
      validation_status: 'VALIDATED',
      validated_by: 'mgr-1',
      validated_at: '2026-12-01T10:10:00Z',
      message: 'Análisis validado correctamente.',
    });
    vi.mocked(designApi.rejectDesignAnalysis).mockResolvedValue({
      analysis_id: 'an-1',
      validation_status: 'REJECTED',
      validated_by: 'mgr-1',
      validated_at: '2026-12-01T10:11:00Z',
      message: 'Análisis rechazado.',
    });
    vi.mocked(designApi.generateStoryDrafts).mockResolvedValue({
      generation_id: 'g-1',
      analysis_id: 'an-1',
      status: 'DONE',
      draft_count: 1,
      message: 'Se generaron 1 borradores de historias.',
    });

    renderPage(true);

    // Click "Analizar diseño" on unanalyzed upload -> FAILED state with retry button
    await user.click(
      await screen.findByRole('button', { name: DESIGN_INTAKE_MESSAGES.analyzeButton }),
    );
    expect(await screen.findByText('El análisis no pudo completarse')).toBeInTheDocument();
    expect(screen.getByText(/Código: NOT_A_UI/)).toBeInTheDocument();

    // Retry analysis -> loads PENDING_VALIDATION with injection_flagged
    await user.click(screen.getByRole('button', { name: 'Reintentar análisis' }));
    expect(await screen.findByText('Resultado del análisis visual')).toBeInTheDocument();
    expect(screen.getByText(/DIS-11/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.generateStories }),
    ).toBeDisabled();

    // Select screen and click component row
    await user.click(screen.getByText('Correo electrónico'));
    expect(screen.getByText(/Seleccionado: Correo electrónico/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Panel principal/i }));

    // Validate analysis -> Generate stories becomes ENABLED even when DIS-11 was flagged
    await user.click(screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.validateAnalysis }));
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.generateStories }),
      ).not.toBeDisabled(),
    );

    // Generate drafts
    await user.click(screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.generateStories }));
    await waitFor(() => expect(designApi.generateStoryDrafts).toHaveBeenCalledWith('p1', 'an-1'));

    // Reject analysis
    await user.click(screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.rejectAnalysis }));
    await waitFor(() => expect(designApi.rejectDesignAnalysis).toHaveBeenCalledWith('p1', 'an-1'));
  });

  it('edits draft fields, criteria, tasks, placement, clones confirmed draft, views history, exports Markdown, and imports batch', async () => {
    const user = userEvent.setup();
    const confirmedDraft: StoryDraft = {
      ...sampleDraft,
      id: 'dr-2',
      status: 'CONFIRMED',
      version: 2,
      content: { ...sampleDraft.content, title: 'Historia confirmada' },
    };

    vi.mocked(designApi.listDesignUploads).mockResolvedValue({ items: [sampleUploadListItem] });
    vi.mocked(designApi.listStoryDrafts).mockResolvedValue({
      analysis_id: 'an-1',
      items: [sampleDraft, confirmedDraft],
      trace_coverage_percent: 100,
      confirmed_count: 1,
      total_count: 2,
    });
    vi.mocked(designApi.editStoryDraft)
      .mockRejectedValueOnce(
        new ApiError(409, {
          code: 'VERSION_CONFLICT',
          message: 'Otro usuario modificó este borrador. Actualice la vista e intente de nuevo.',
          fields: {},
        }),
      )
      .mockResolvedValueOnce({ ...sampleDraft, status: 'EDITED', version: 2 });
    vi.mocked(designApi.confirmStoryDraft).mockResolvedValue({
      draft_id: 'dr-1',
      status: 'CONFIRMED',
      version: 2,
      message: 'Borrador confirmado.',
    });
    vi.mocked(designApi.discardStoryDraft).mockResolvedValue({
      draft_id: 'dr-1',
      status: 'DISCARDED',
      version: 2,
      message: 'Borrador descartado.',
    });
    vi.mocked(designApi.cloneStoryDraft).mockResolvedValue({
      ...sampleDraft,
      id: 'dr-3',
      status: 'DRAFT',
      version: 1,
    });
    vi.mocked(designApi.getDraftHistory).mockResolvedValue({
      draft_id: 'dr-1',
      items: [
        {
          id: 'h-1',
          actor_id: 'mgr-1',
          action: 'EDITED',
          field: 'title',
          old_value: 'A',
          new_value: 'B',
          at: '2026-12-01T10:15:00Z',
        },
      ],
    });
    vi.mocked(designApi.exportDraftMarkdown).mockResolvedValue({
      markdown: '# Historia\n',
      filename: 'borrador-dr-1.md',
    });
    vi.mocked(designApi.importConfirmedDrafts).mockResolvedValue({
      imported: [
        {
          draft_id: 'dr-2',
          story_id: 'st-99',
          code: 'HU_DN_01_1',
          epic_id: 'ep-1',
          tasks_created: 2,
          already_imported: false,
        },
      ],
      failed: [{ draft_id: 'dr-x', code: 'FAILED', message: 'Error parcial' }],
      message: 'Se importaron 1 historias al backlog.',
    });

    renderPage(true);

    expect(await screen.findByText('Resultado del análisis visual')).toBeInTheDocument();
    expect(screen.getByText(DESIGN_INTAKE_MESSAGES.accessibilityBadge)).toBeInTheDocument();
    expect(await screen.findByText('Trazabilidad: 100%')).toBeInTheDocument();

    // Edit core fields, criteria, tasks, and placement
    const titleInput = await screen.findByLabelText('Título de la historia');
    await user.clear(titleInput);
    await user.type(titleInput, 'Título editado');
    await user.type(screen.getByLabelText('Rol'), ' VIP');
    await user.selectOptions(screen.getByLabelText('Estimación (Fibonacci)'), '8');
    await user.selectOptions(screen.getByLabelText('Prioridad MoSCoW'), 'Should have');
    await user.type(screen.getByLabelText('Característica / Funcionalidad'), ' extra');
    await user.type(screen.getByLabelText('Razón / Resultado'), ' rápido');

    await user.click(screen.getByRole('button', { name: /Agregar criterio manual/i }));
    await user.type(screen.getByLabelText('Dónde criterio 1'), ' v2');
    await user.type(screen.getByLabelText('Campos criterio 1'), ' +2FA');
    await user.type(screen.getByLabelText('Validación criterio 1'), ' estricta');
    await user.type(screen.getByLabelText('Éxito criterio 1'), ' ok');
    await user.click(screen.getByRole('button', { name: 'Eliminar criterio 3' }));

    await user.click(screen.getByRole('button', { name: /Agregar tarea/i }));
    await user.selectOptions(screen.getByLabelText('Tipo de tarea 1'), 'QA');
    await user.type(screen.getByLabelText('Título tarea 1'), ' ampliada');
    await user.click(screen.getByRole('button', { name: 'Quitar tarea 3' }));

    await user.clear(screen.getByLabelText('Nombre de nueva épica'));
    await user.type(screen.getByLabelText('Nombre de nueva épica'), 'Épica Auth');
    await user.click(screen.getByRole('button', { name: /Cambiar a Backlog sin sprint/i }));

    // First save -> VERSION_CONFLICT banner; second save -> succeeds
    await user.click(screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.saveChanges }));
    expect(
      (
        await screen.findAllByText(
          /Otro usuario modificó este borrador\. Actualice la vista e intente de nuevo\./,
        )
      ).length,
    ).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.saveChanges }));
    await waitFor(() => expect(designApi.editStoryDraft).toHaveBeenCalledTimes(2));

    // History + Export Markdown + Confirm + Discard
    await user.click(screen.getByRole('button', { name: 'Historial' }));
    expect(await screen.findByText(/Historial de cambios del borrador/)).toBeInTheDocument();

    const exportBtns = screen.getAllByRole('button', {
      name: DESIGN_INTAKE_MESSAGES.exportMarkdown,
    });
    await user.click(exportBtns[0]!);
    await waitFor(() => expect(designApi.exportDraftMarkdown).toHaveBeenCalledWith('p1', 'dr-1'));

    await user.click(screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.confirmDraft }));
    await waitFor(() =>
      expect(designApi.confirmStoryDraft).toHaveBeenCalledWith('p1', 'dr-1', false),
    );

    await user.click(screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.discardDraft }));
    await waitFor(() => expect(designApi.discardStoryDraft).toHaveBeenCalledWith('p1', 'dr-1'));

    // Switch to confirmed draft and clone it
    await user.click(screen.getByRole('button', { name: /Historia confirmada/i }));
    await user.click(screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.createNewVersion }));
    await waitFor(() => expect(designApi.cloneStoryDraft).toHaveBeenCalledWith('p1', 'dr-2'));

    // Toggle import checkbox off and on, then open modal and confirm batch import
    const importCheckbox = screen.getByLabelText(
      /Seleccionar borrador Historia confirmada para importar/i,
    );
    await user.click(importCheckbox);
    await user.click(importCheckbox);

    await user.click(screen.getByRole('button', { name: /Importar confirmados \(1\)/ }));
    expect(await screen.findByText('Confirmar importación al backlog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirmar importación' }));

    await waitFor(() =>
      expect(designApi.importConfirmedDrafts).toHaveBeenCalledWith(
        'p1',
        ['dr-2'],
        expect.any(String),
      ),
    );
    expect(await screen.findByText('HU_DN_01_1')).toBeInTheDocument();
    expect(screen.getByText(/Error parcial/)).toBeInTheDocument();
  });

  it('blocks confirmation when duplicate >= 90%, handles NO_TRAZABLE, and restricts developer role', async () => {
    mockAuthState.user.role = 'developer';
    const blockedDraft: StoryDraft = {
      ...sampleDraft,
      created_by: 'mgr-1',
      trace_status: 'NO_TRAZABLE',
      blocked_by_duplicate: true,
      duplicate_candidates: [{ story_id: 'st-1', title: 'Login existente', similarity: 0.95 }],
    };
    vi.mocked(designApi.listDesignUploads).mockResolvedValue({ items: [sampleUploadListItem] });
    vi.mocked(designApi.listStoryDrafts).mockResolvedValue({
      analysis_id: 'an-1',
      items: [blockedDraft],
      trace_coverage_percent: 0,
      confirmed_count: 0,
      total_count: 1,
    });
    vi.mocked(designApi.suggestDraftPlacement).mockResolvedValue({
      ...samplePlacement,
      duplicates: [{ story_id: 'st-1', title: 'Login existente', similarity: 0.95 }],
      blocked_by_duplicate: true,
    });
    vi.mocked(designApi.confirmStoryDraft).mockResolvedValue({
      draft_id: 'dr-1',
      status: 'CONFIRMED',
      version: 2,
      message: 'Borrador confirmado.',
    });

    const user = userEvent.setup();
    renderPage(false);

    // Developer sees restriction hints for validation and import
    expect(await screen.findByText(DESIGN_INTAKE_MESSAGES.onlyAdminManagerValidate)).toBeVisible();
    expect(await screen.findByText(DESIGN_INTAKE_MESSAGES.onlyAdminManagerImport)).toBeVisible();
    expect(
      await screen.findByText(/Bloqueado por posible duplicado \(similitud ≥ 90%\)/),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/NO_TRAZABLE/).length).toBeGreaterThanOrEqual(1);

    // Creator can override duplicate >= 90% via "Importar de todos modos"
    await user.click(screen.getByRole('button', { name: DESIGN_INTAKE_MESSAGES.importAnyway }));
    await waitFor(() =>
      expect(designApi.confirmStoryDraft).toHaveBeenCalledWith('p1', 'dr-1', true),
    );
  });

  it('renders PROCESSING polling indicator cleanly', async () => {
    vi.mocked(designApi.listDesignUploads).mockResolvedValue({ items: [sampleUploadListItem] });
    vi.mocked(designApi.getDesignAnalysis).mockResolvedValue({
      ...sampleAnalysis,
      status: 'PROCESSING',
      progress_stage: 'CALLING_VISION',
      result: null,
    });

    renderPage(true);
    expect(await screen.findByText('Analizando diseño de interfaz…')).toBeInTheDocument();
    expect(screen.getByText(/Etapa actual: CALLING_VISION/)).toBeInTheDocument();
  });
});
