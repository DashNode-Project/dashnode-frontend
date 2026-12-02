import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  History,
  Plus,
  Save,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { projectStoryReaderPath } from '@/app/paths';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/demo-ui';
import { ProjectModal } from '@/features/projects/ProjectModal';
import { ApiError, isTechnicalFailure } from '@/lib/api/errors';
import { useToast } from '@/lib/toast/ToastProvider';
import {
  cloneStoryDraft,
  confirmStoryDraft,
  discardStoryDraft,
  editStoryDraft,
  exportDraftMarkdown,
  getDraftHistory,
  importConfirmedDrafts,
  suggestDraftPlacement,
} from '../api';
import {
  DESIGN_INTAKE_MESSAGES,
  FIBONACCI_OPTIONS,
  MOSCOW_OPTIONS,
  TASK_TYPE_OPTIONS,
} from '../messages';
import type {
  DraftContent,
  DraftCriterion,
  DraftHistoryItem,
  DraftMoscow,
  DraftTask,
  ImportDraftsResponse,
  PlacementSuggestion,
  StoryDraft,
} from '../types';

interface DraftsReviewPanelProps {
  projectId: string;
  drafts: StoryDraft[];
  traceCoveragePercent: number;
  confirmedCount: number;
  canImport: boolean;
  canManageAll: boolean;
  currentUserId: string;
  onRefreshDrafts: () => Promise<void>;
}

const fieldClass =
  'w-full rounded-md border border-white/10 bg-[#1E1F2B] px-3 py-2 text-sm text-[#F9FAFB] placeholder:text-[#6B7280] focus:border-blue-500 focus:outline-none';

function statusTone(status: StoryDraft['status']): 'neutral' | 'blue' | 'green' | 'red' | 'violet' {
  switch (status) {
    case 'CONFIRMED':
      return 'green';
    case 'IMPORTED':
      return 'violet';
    case 'DISCARDED':
      return 'red';
    case 'EDITED':
      return 'blue';
    default:
      return 'neutral';
  }
}

export function DraftsReviewPanel({
  projectId,
  drafts,
  traceCoveragePercent,
  confirmedCount,
  canImport,
  canManageAll,
  currentUserId,
  onRefreshDrafts,
}: DraftsReviewPanelProps) {
  const { showToast } = useToast();
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(drafts[0]?.id ?? null);
  const [checkedForImport, setCheckedForImport] = useState<Record<string, boolean>>({});
  const [editedFormsById, setEditedFormsById] = useState<Record<string, DraftContent>>({});
  const [epicChoiceById, setEpicChoiceById] = useState<Record<string, string>>({});
  const [newEpicNameById, setNewEpicNameById] = useState<Record<string, string>>({});
  const [sprintChoiceById, setSprintChoiceById] = useState<Record<string, string>>({});
  const [placementByDraftId, setPlacementByDraftId] = useState<Record<string, PlacementSuggestion>>(
    {},
  );
  const [placementErrorById, setPlacementErrorById] = useState<Record<string, boolean>>({});
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyItems, setHistoryItems] = useState<DraftHistoryItem[]>([]);
  const [versionConflict, setVersionConflict] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importResult, setImportResult] = useState<ImportDraftsResponse | null>(null);

  const activeDraft = useMemo(
    () => drafts.find((d) => d.id === selectedDraftId) ?? drafts[0] ?? null,
    [drafts, selectedDraftId],
  );

  const activeDraftKey = activeDraft ? `${activeDraft.id}:${activeDraft.version}` : '';
  const formContent = activeDraft ? (editedFormsById[activeDraftKey] ?? activeDraft.content) : null;
  const setFormContent = useCallback(
    (next: DraftContent) => {
      if (!activeDraftKey) return;
      setEditedFormsById((prev) => ({ ...prev, [activeDraftKey]: next }));
    },
    [activeDraftKey],
  );

  const placement = activeDraft ? (placementByDraftId[activeDraft.id] ?? null) : null;
  const placementLoading = Boolean(
    activeDraft && !(activeDraft.id in placementByDraftId) && !placementErrorById[activeDraft.id],
  );
  const epicChoiceId = activeDraft
    ? (epicChoiceById[activeDraft.id] ??
      (placement
        ? placement.epic.is_new
          ? '__new__'
          : (placement.epic.id ?? '__new__')
        : (activeDraft.suggested_epic_id ?? '__new__')))
    : '__new__';
  const newEpicName = activeDraft
    ? (newEpicNameById[activeDraft.id] ??
      (placement?.epic.is_new ? placement.epic.name : (activeDraft.suggested_epic_name ?? '')))
    : '';
  const sprintChoiceId = activeDraft
    ? (sprintChoiceById[activeDraft.id] ??
      placement?.sprint?.id ??
      activeDraft.suggested_sprint_id ??
      '')
    : '';

  const setEpicChoiceId = (val: string) => {
    if (!activeDraft) return;
    setEpicChoiceById((prev) => ({ ...prev, [activeDraft.id]: val }));
  };
  const setNewEpicName = (val: string) => {
    if (!activeDraft) return;
    setNewEpicNameById((prev) => ({ ...prev, [activeDraft.id]: val }));
  };

  useEffect(() => {
    const targetId = activeDraft?.id;
    if (!targetId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await suggestDraftPlacement(projectId, targetId);
        if (cancelled) return;
        setPlacementByDraftId((prev) => ({ ...prev, [targetId]: res }));
      } catch (err) {
        if (!cancelled) {
          setPlacementErrorById((prev) => ({ ...prev, [targetId]: true }));
          showToast(
            err instanceof ApiError && !isTechnicalFailure(err)
              ? err.message
              : DESIGN_INTAKE_MESSAGES.loadFailure,
            'error',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeDraft?.id, projectId, showToast]);

  const canModifyActive =
    activeDraft !== null && (canManageAll || activeDraft.created_by === currentUserId);
  const isEditable =
    canModifyActive &&
    activeDraft !== null &&
    activeDraft.status !== 'CONFIRMED' &&
    activeDraft.status !== 'IMPORTED';

  const editedSet = useMemo(
    () => new Set(activeDraft?.edited_fields ?? []),
    [activeDraft?.edited_fields],
  );

  const handleSave = async () => {
    if (!activeDraft || !formContent) return;
    setBusy(true);
    setVersionConflict(null);
    try {
      await editStoryDraft(projectId, activeDraft.id, {
        version: activeDraft.version,
        title: formContent.title,
        role: formContent.role,
        feature: formContent.feature,
        reason: formContent.reason,
        criteria: formContent.criteria,
        tech_spec: formContent.tech_spec,
        dor: formContent.dor,
        dod: formContent.dod,
        tasks: formContent.tasks,
        estimate: formContent.estimate,
        moscow: formContent.moscow,
        assumptions: formContent.assumptions,
        open_questions: formContent.open_questions,
        suggested_epic_id: epicChoiceId === '__new__' ? null : epicChoiceId,
        suggested_epic_name: epicChoiceId === '__new__' ? newEpicName : null,
        suggested_sprint_id: sprintChoiceId || null,
        clear_sprint: !sprintChoiceId,
      });
      showToast('Borrador actualizado.', 'success');
      await onRefreshDrafts();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'VERSION_CONFLICT') {
        setVersionConflict(err.message);
      }
      showToast(
        err instanceof ApiError && !isTechnicalFailure(err)
          ? err.message
          : DESIGN_INTAKE_MESSAGES.technicalFailure,
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirm = async (overrideDuplicate = false) => {
    if (!activeDraft) return;
    setBusy(true);
    try {
      const res = await confirmStoryDraft(projectId, activeDraft.id, overrideDuplicate);
      showToast(res.message, 'success');
      await onRefreshDrafts();
    } catch (err) {
      showToast(
        err instanceof ApiError && !isTechnicalFailure(err)
          ? err.message
          : DESIGN_INTAKE_MESSAGES.technicalFailure,
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDiscard = async () => {
    if (!activeDraft) return;
    setBusy(true);
    try {
      const res = await discardStoryDraft(projectId, activeDraft.id);
      showToast(res.message, 'info');
      await onRefreshDrafts();
    } catch (err) {
      showToast(
        err instanceof ApiError && !isTechnicalFailure(err)
          ? err.message
          : DESIGN_INTAKE_MESSAGES.technicalFailure,
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleClone = async () => {
    if (!activeDraft) return;
    setBusy(true);
    try {
      const cloned = await cloneStoryDraft(projectId, activeDraft.id);
      showToast('Se creó una nueva versión editable del borrador.', 'success');
      await onRefreshDrafts();
      setSelectedDraftId(cloned.id);
    } catch (err) {
      showToast(
        err instanceof ApiError && !isTechnicalFailure(err)
          ? err.message
          : DESIGN_INTAKE_MESSAGES.technicalFailure,
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleOpenHistory = async () => {
    if (!activeDraft) return;
    setHistoryOpen((prev) => !prev);
    try {
      const res = await getDraftHistory(projectId, activeDraft.id);
      setHistoryItems(res.items);
    } catch {
      setHistoryItems([]);
    }
  };

  const handleExportMarkdown = async (draftId: string) => {
    try {
      const { markdown, filename } = await exportDraftMarkdown(projectId, draftId);
      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Exportado ${filename}`, 'success');
    } catch (err) {
      showToast(
        err instanceof ApiError && !isTechnicalFailure(err)
          ? err.message
          : DESIGN_INTAKE_MESSAGES.technicalFailure,
        'error',
      );
    }
  };

  const isDraftChecked = useCallback(
    (d: StoryDraft) =>
      checkedForImport[d.id] ?? (d.status === 'CONFIRMED' && !d.blocked_by_duplicate),
    [checkedForImport],
  );

  const selectedImportDrafts = useMemo(
    () =>
      drafts.filter(
        (d) => d.status === 'CONFIRMED' && !d.blocked_by_duplicate && isDraftChecked(d),
      ),
    [drafts, isDraftChecked],
  );

  const totalTasksToCreate = useMemo(
    () => selectedImportDrafts.reduce((acc, d) => acc + d.content.tasks.length, 0),
    [selectedImportDrafts],
  );

  const newEpicsToCreate = useMemo(() => {
    const names = new Set<string>();
    for (const d of selectedImportDrafts) {
      if (!d.suggested_epic_id) {
        names.add(d.suggested_epic_name?.trim() || 'Diseño a historias');
      }
    }
    return names.size;
  }, [selectedImportDrafts]);

  const handleConfirmImport = async () => {
    if (selectedImportDrafts.length === 0) return;
    setBusy(true);
    try {
      const idemKey = crypto.randomUUID();
      const res = await importConfirmedDrafts(
        projectId,
        selectedImportDrafts.map((d) => d.id),
        idemKey,
      );
      setImportResult(res);
      setImportModalOpen(false);
      showToast(res.message, res.failed.length > 0 ? 'info' : 'success');
      await onRefreshDrafts();
    } catch (err) {
      showToast(
        err instanceof ApiError && !isTechnicalFailure(err)
          ? err.message
          : DESIGN_INTAKE_MESSAGES.technicalFailure,
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const addManualCriterion = () => {
    if (!formContent) return;
    const nextCrit: DraftCriterion = {
      id: `manual-${formContent.criteria.length + 1}`,
      where: 'Pantalla correspondiente',
      fields: 'Campos involucrados',
      validation: 'Regla de validación',
      restriction: 'Miembro activo del proyecto',
      success: 'Operación completada correctamente.',
      failure: 'Mensaje de validación claro.',
      technical_failure: DESIGN_INTAKE_MESSAGES.technicalFailure,
      source_ref: null,
      inferred: false,
      origin: 'manual',
    };
    setFormContent({ ...formContent, criteria: [...formContent.criteria, nextCrit] });
  };

  const addTask = () => {
    if (!formContent) return;
    const nextTask: DraftTask = {
      title: 'Nueva tarea técnica',
      type: 'Frontend',
      source_ref: null,
    };
    setFormContent({ ...formContent, tasks: [...formContent.tasks, nextTask] });
  };

  if (drafts.length === 0) {
    return (
      <Card className="border-white/10 p-6 text-center">
        <p className="text-sm text-[#9CA3AF]">
          Aún no hay borradores generados para este análisis.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top summary bar */}
      <Card className="border-white/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-[#F9FAFB]">
              Borradores de historias ({confirmedCount} / {drafts.length} confirmados)
            </h2>
            <Badge tone={traceCoveragePercent >= 85 ? 'green' : 'amber'}>
              Trazabilidad: {traceCoveragePercent}%
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canImport ? (
              <Button
                type="button"
                variant="primary"
                disabled={selectedImportDrafts.length === 0 || busy}
                onClick={() => setImportModalOpen(true)}
              >
                <Upload className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {DESIGN_INTAKE_MESSAGES.importConfirmed} ({selectedImportDrafts.length})
              </Button>
            ) : (
              <span className="text-xs text-[#9CA3AF]">
                {DESIGN_INTAKE_MESSAGES.onlyAdminManagerImport}
              </span>
            )}
          </div>
        </div>

        {importResult ? (
          <div className="mt-4 space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
            <p className="font-semibold text-emerald-200">{importResult.message}</p>
            {importResult.imported.length > 0 ? (
              <ul className="space-y-1 text-emerald-100">
                {importResult.imported.map((it) => (
                  <li key={it.draft_id} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span className="font-mono">{it.code}</span>
                    <Link
                      to={projectStoryReaderPath(projectId, it.story_id)}
                      className="inline-flex items-center gap-1 text-blue-300 underline hover:text-blue-200"
                    >
                      Ver en backlog
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            {importResult.failed.length > 0 ? (
              <ul className="space-y-1 text-amber-200">
                {importResult.failed.map((f) => (
                  <li key={f.draft_id}>
                    • {f.code}: {f.message}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </Card>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left column: Draft list */}
        <Card className="border-white/10 p-3 lg:col-span-4">
          <ul className="space-y-2" aria-label="Lista de borradores">
            {drafts.map((d) => {
              const isSelected = activeDraft?.id === d.id;
              const importable = d.status === 'CONFIRMED' && !d.blocked_by_duplicate;
              return (
                <li
                  key={d.id}
                  className={`rounded-lg border p-3 transition-colors ${
                    isSelected
                      ? 'border-blue-500/60 bg-blue-500/10'
                      : 'border-white/10 bg-[#161722] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {canImport && importable ? (
                      <input
                        type="checkbox"
                        aria-label={`Seleccionar borrador ${d.content.title} para importar`}
                        checked={isDraftChecked(d)}
                        onChange={(e) =>
                          setCheckedForImport((prev) => ({ ...prev, [d.id]: e.target.checked }))
                        }
                        className="mt-1 h-4 w-4 rounded border-white/20 bg-[#1E1F2B] text-blue-600"
                      />
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setSelectedDraftId(d.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-sm font-medium text-[#F9FAFB]">
                        {d.imported_story_code ? `${d.imported_story_code} · ` : ''}
                        {d.content.title}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <Badge tone={statusTone(d.status)}>{d.status}</Badge>
                        <Badge tone={d.trace_status === 'OK' ? 'teal' : 'red'}>
                          {d.trace_status}
                        </Badge>
                        <Badge tone="blue">{d.content.estimate.points} pts</Badge>
                        <Badge tone="neutral">{d.content.moscow}</Badge>
                        {d.blocked_by_duplicate ? <Badge tone="red">Duplicado ≥90%</Badge> : null}
                      </div>
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-white/5 pt-2">
                    <span className="text-[11px] text-[#6B7280]">v{d.version}</span>
                    <button
                      type="button"
                      onClick={() => void handleExportMarkdown(d.id)}
                      className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      {DESIGN_INTAKE_MESSAGES.exportMarkdown}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        {/* Right column: Active draft editor + Placement */}
        {activeDraft && formContent ? (
          <div className="space-y-4 lg:col-span-8">
            <Card className="border-white/10 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={statusTone(activeDraft.status)}>{activeDraft.status}</Badge>
                  <Badge tone={activeDraft.trace_status === 'OK' ? 'teal' : 'red'}>
                    {activeDraft.trace_status}
                  </Badge>
                  <span className="text-xs text-[#9CA3AF]">Versión {activeDraft.version}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="ghost" onClick={() => void handleOpenHistory()}>
                    <History className="mr-1 h-4 w-4" aria-hidden="true" />
                    Historial
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => void handleExportMarkdown(activeDraft.id)}
                  >
                    <Download className="mr-1 h-4 w-4" aria-hidden="true" />
                    {DESIGN_INTAKE_MESSAGES.exportMarkdown}
                  </Button>

                  {activeDraft.status === 'CONFIRMED' && canModifyActive ? (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void handleClone()}
                    >
                      <Copy className="mr-1 h-4 w-4" aria-hidden="true" />
                      {DESIGN_INTAKE_MESSAGES.createNewVersion}
                    </Button>
                  ) : null}

                  {isEditable ? (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void handleSave()}
                    >
                      <Save className="mr-1 h-4 w-4" aria-hidden="true" />
                      {DESIGN_INTAKE_MESSAGES.saveChanges}
                    </Button>
                  ) : null}

                  {canModifyActive &&
                  activeDraft.status !== 'IMPORTED' &&
                  activeDraft.status !== 'CONFIRMED' ? (
                    <Button
                      type="button"
                      variant="primary"
                      disabled={
                        busy ||
                        activeDraft.trace_status === 'NO_TRAZABLE' ||
                        activeDraft.blocked_by_duplicate
                      }
                      onClick={() => void handleConfirm(false)}
                    >
                      <Check className="mr-1 h-4 w-4" aria-hidden="true" />
                      {DESIGN_INTAKE_MESSAGES.confirmDraft}
                    </Button>
                  ) : null}

                  {canModifyActive &&
                  activeDraft.status !== 'IMPORTED' &&
                  activeDraft.status !== 'DISCARDED' ? (
                    <Button
                      type="button"
                      variant="danger"
                      disabled={busy}
                      onClick={() => void handleDiscard()}
                    >
                      <XCircle className="mr-1 h-4 w-4" aria-hidden="true" />
                      {DESIGN_INTAKE_MESSAGES.discardDraft}
                    </Button>
                  ) : null}
                </div>
              </div>

              {versionConflict ? (
                <div
                  role="alert"
                  className="mt-3 flex items-center justify-between rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
                >
                  <span>{versionConflict}</span>
                  <Button type="button" variant="secondary" onClick={() => void onRefreshDrafts()}>
                    Recargar borrador
                  </Button>
                </div>
              ) : null}

              {activeDraft.trace_status === 'NO_TRAZABLE' ? (
                <div
                  role="alert"
                  className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200"
                >
                  Este borrador está marcado como <strong>NO_TRAZABLE</strong> porque no tiene
                  criterios con fuente válida. Edítalo o agrega criterios manuales antes de
                  confirmarlo.
                </div>
              ) : null}

              {/* Core fields */}
              <div className="mt-4 space-y-4">
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <label htmlFor="draft-title" className="text-xs font-medium text-[#D1D5DB]">
                      Título de la historia
                    </label>
                    {editedSet.has('title') ? <Badge tone="amber">Editado</Badge> : null}
                  </div>
                  <input
                    id="draft-title"
                    type="text"
                    disabled={!isEditable}
                    value={formContent.title}
                    onChange={(e) => setFormContent({ ...formContent, title: e.target.value })}
                    className={fieldClass}
                  />
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                  <div>
                    <div className="mb-1 flex items-center gap-2">
                      <label htmlFor="draft-role" className="text-xs font-medium text-[#D1D5DB]">
                        Rol
                      </label>
                      {editedSet.has('role') ? <Badge tone="amber">Editado</Badge> : null}
                    </div>
                    <input
                      id="draft-role"
                      type="text"
                      disabled={!isEditable}
                      value={formContent.role}
                      onChange={(e) => setFormContent({ ...formContent, role: e.target.value })}
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center gap-2">
                      <label htmlFor="draft-points" className="text-xs font-medium text-[#D1D5DB]">
                        Estimación (Fibonacci)
                      </label>
                      {editedSet.has('estimate') ? <Badge tone="amber">Editado</Badge> : null}
                    </div>
                    <select
                      id="draft-points"
                      disabled={!isEditable}
                      value={formContent.estimate.points}
                      onChange={(e) =>
                        setFormContent({
                          ...formContent,
                          estimate: {
                            ...formContent.estimate,
                            points: Number(e.target.value) as 1 | 2 | 3 | 5 | 8 | 13,
                          },
                        })
                      }
                      className={fieldClass}
                    >
                      {FIBONACCI_OPTIONS.map((pt) => (
                        <option key={pt} value={pt}>
                          {pt} puntos
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className="mb-1 flex items-center gap-2">
                      <label htmlFor="draft-moscow" className="text-xs font-medium text-[#D1D5DB]">
                        Prioridad MoSCoW
                      </label>
                      {editedSet.has('moscow') ? <Badge tone="amber">Editado</Badge> : null}
                    </div>
                    <select
                      id="draft-moscow"
                      disabled={!isEditable}
                      value={formContent.moscow}
                      onChange={(e) =>
                        setFormContent({
                          ...formContent,
                          moscow: e.target.value as DraftMoscow,
                        })
                      }
                      className={fieldClass}
                    >
                      {MOSCOW_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <p className="text-xs text-[#9CA3AF]">
                  Justificación estimación: {formContent.estimate.rationale}
                </p>

                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="draft-feature"
                      className="mb-1 block text-xs font-medium text-[#D1D5DB]"
                    >
                      Característica / Funcionalidad
                    </label>
                    <textarea
                      id="draft-feature"
                      rows={2}
                      disabled={!isEditable}
                      value={formContent.feature}
                      onChange={(e) => setFormContent({ ...formContent, feature: e.target.value })}
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="draft-reason"
                      className="mb-1 block text-xs font-medium text-[#D1D5DB]"
                    >
                      Razón / Resultado
                    </label>
                    <textarea
                      id="draft-reason"
                      rows={2}
                      disabled={!isEditable}
                      value={formContent.reason}
                      onChange={(e) => setFormContent({ ...formContent, reason: e.target.value })}
                      className={fieldClass}
                    />
                  </div>
                </div>

                {/* Criteria section */}
                <div className="space-y-2 border-t border-white/10 pt-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#F9FAFB]">
                        Criterios de aceptación ({formContent.criteria.length})
                      </h3>
                      {editedSet.has('criteria') ? <Badge tone="amber">Editado</Badge> : null}
                    </div>
                    {isEditable ? (
                      <Button type="button" variant="ghost" onClick={addManualCriterion}>
                        <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        Agregar criterio manual
                      </Button>
                    ) : null}
                  </div>

                  {formContent.criteria.map((crit, cIdx) => (
                    <div
                      key={crit.id}
                      className="space-y-2 rounded-lg border border-white/10 bg-[#161722] p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-[#F9FAFB]">Criterio #{cIdx + 1}</span>
                          {crit.source_ref && !crit.inferred ? (
                            <Badge tone="teal">{crit.source_ref}</Badge>
                          ) : crit.origin === 'manual' ? (
                            <Badge tone="violet">manual</Badge>
                          ) : (
                            <Badge tone="amber">inferido</Badge>
                          )}
                        </div>
                        {isEditable && formContent.criteria.length > 1 ? (
                          <button
                            type="button"
                            aria-label={`Eliminar criterio ${cIdx + 1}`}
                            onClick={() =>
                              setFormContent({
                                ...formContent,
                                criteria: formContent.criteria.filter((_, i) => i !== cIdx),
                              })
                            }
                            className="rounded p-1 text-red-400 hover:bg-red-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>

                      <div className="grid gap-2 md:grid-cols-2">
                        <input
                          type="text"
                          aria-label={`Dónde criterio ${cIdx + 1}`}
                          disabled={!isEditable}
                          value={crit.where}
                          onChange={(e) => {
                            const updated = [...formContent.criteria];
                            updated[cIdx] = { ...crit, where: e.target.value };
                            setFormContent({ ...formContent, criteria: updated });
                          }}
                          className={fieldClass}
                          placeholder="Dónde"
                        />
                        <input
                          type="text"
                          aria-label={`Campos criterio ${cIdx + 1}`}
                          disabled={!isEditable}
                          value={crit.fields}
                          onChange={(e) => {
                            const updated = [...formContent.criteria];
                            updated[cIdx] = { ...crit, fields: e.target.value };
                            setFormContent({ ...formContent, criteria: updated });
                          }}
                          className={fieldClass}
                          placeholder="Campos"
                        />
                        <input
                          type="text"
                          aria-label={`Validación criterio ${cIdx + 1}`}
                          disabled={!isEditable}
                          value={crit.validation}
                          onChange={(e) => {
                            const updated = [...formContent.criteria];
                            updated[cIdx] = { ...crit, validation: e.target.value };
                            setFormContent({ ...formContent, criteria: updated });
                          }}
                          className={fieldClass}
                          placeholder="Validación"
                        />
                        <input
                          type="text"
                          aria-label={`Éxito criterio ${cIdx + 1}`}
                          disabled={!isEditable}
                          value={crit.success}
                          onChange={(e) => {
                            const updated = [...formContent.criteria];
                            updated[cIdx] = { ...crit, success: e.target.value };
                            setFormContent({ ...formContent, criteria: updated });
                          }}
                          className={fieldClass}
                          placeholder="Éxito"
                        />
                      </div>
                      <p className="text-[#9CA3AF]">
                        <strong>Restricción:</strong> {crit.restriction} · <strong>Fallo:</strong>{' '}
                        {crit.failure}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Tasks section */}
                <div className="space-y-2 border-t border-white/10 pt-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#F9FAFB]">
                        Tareas técnicas ({formContent.tasks.length})
                      </h3>
                      {editedSet.has('tasks') ? <Badge tone="amber">Editado</Badge> : null}
                    </div>
                    {isEditable ? (
                      <Button type="button" variant="ghost" onClick={addTask}>
                        <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        Agregar tarea
                      </Button>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    {formContent.tasks.map((task, tIdx) => (
                      <div key={`task-${tIdx}`} className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Tipo de tarea ${tIdx + 1}`}
                          disabled={!isEditable}
                          value={task.type}
                          onChange={(e) => {
                            const updated = [...formContent.tasks];
                            updated[tIdx] = {
                              ...task,
                              type: e.target.value as DraftTask['type'],
                            };
                            setFormContent({ ...formContent, tasks: updated });
                          }}
                          className="rounded-md border border-white/10 bg-[#1E1F2B] px-2 py-2 text-xs text-[#F9FAFB]"
                        >
                          {TASK_TYPE_OPTIONS.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          aria-label={`Título tarea ${tIdx + 1}`}
                          disabled={!isEditable}
                          value={task.title}
                          onChange={(e) => {
                            const updated = [...formContent.tasks];
                            updated[tIdx] = { ...task, title: e.target.value };
                            setFormContent({ ...formContent, tasks: updated });
                          }}
                          className={`${fieldClass} flex-1`}
                        />
                        {isEditable && formContent.tasks.length > 1 ? (
                          <button
                            type="button"
                            aria-label={`Quitar tarea ${tIdx + 1}`}
                            onClick={() =>
                              setFormContent({
                                ...formContent,
                                tasks: formContent.tasks.filter((_, i) => i !== tIdx),
                              })
                            }
                            className="rounded p-1.5 text-red-400 hover:bg-red-500/15"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {historyOpen ? (
                <div className="mt-4 border-t border-white/10 pt-3">
                  <h4 className="mb-2 text-xs font-semibold text-[#D1D5DB]">
                    Historial de cambios del borrador
                  </h4>
                  {historyItems.length === 0 ? (
                    <p className="text-xs text-[#6B7280]">Sin eventos registrados aún.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-[#9CA3AF]">
                      {historyItems.map((h) => (
                        <li key={h.id} className="rounded bg-[#161722] px-2.5 py-1.5">
                          <strong className="text-[#F9FAFB]">{h.action}</strong>
                          {h.field ? ` (${h.field})` : ''} · {new Date(h.at).toLocaleString()}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </Card>

            {/* HU_DN_10_138 Placement & Duplicates Card */}
            <Card className="border-white/10 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#F9FAFB]">
                  <GitBranch className="h-4 w-4 text-blue-400" aria-hidden="true" />
                  {DESIGN_INTAKE_MESSAGES.placementSectionTitle}
                </h3>
                {placementLoading ? (
                  <span className="text-xs text-[#9CA3AF]">Calculando sugerencia…</span>
                ) : null}
              </div>

              {placement ? (
                <div className="space-y-3 text-xs">
                  <p className="text-[#D1D5DB]">{placement.reason}</p>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-lg border border-white/10 bg-[#161722] p-3">
                      <p className="text-[#9CA3AF]">Épica sugerida</p>
                      <p className="mt-1 font-medium text-[#F9FAFB]">
                        {placement.epic.is_new
                          ? `${DESIGN_INTAKE_MESSAGES.createNewEpicLabel}: ${placement.epic.name}`
                          : placement.epic.name}
                      </p>
                      {placement.epic.is_new && isEditable ? (
                        <input
                          type="text"
                          aria-label="Nombre de nueva épica"
                          value={newEpicName}
                          onChange={(e) => {
                            setEpicChoiceId('__new__');
                            setNewEpicName(e.target.value);
                          }}
                          className={`${fieldClass} mt-2`}
                          placeholder="Nombre de nueva épica"
                        />
                      ) : null}
                    </div>
                    <div className="rounded-lg border border-white/10 bg-[#161722] p-3">
                      <p className="text-[#9CA3AF]">Sprint sugerido</p>
                      <p className="mt-1 font-medium text-[#F9FAFB]">
                        {sprintChoiceId && placement.sprint
                          ? `${placement.sprint.name} (${placement.sprint.status})`
                          : DESIGN_INTAKE_MESSAGES.noSprintLabel}
                      </p>
                      {placement.sprint && isEditable ? (
                        <button
                          type="button"
                          onClick={() =>
                            setSprintChoiceById((prev) => ({
                              ...prev,
                              [activeDraft.id]: sprintChoiceId ? '' : (placement.sprint?.id ?? ''),
                            }))
                          }
                          className="mt-2 text-xs text-blue-400 hover:underline"
                        >
                          {sprintChoiceId
                            ? `Cambiar a ${DESIGN_INTAKE_MESSAGES.noSprintLabel}`
                            : `Usar ${placement.sprint.name}`}
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {placement.duplicates.length > 0 ? (
                    <div
                      className={`rounded-lg border p-3 ${
                        placement.blocked_by_duplicate
                          ? 'border-red-500/40 bg-red-500/10'
                          : 'border-amber-500/30 bg-amber-500/10'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold text-[#F9FAFB]">
                        <AlertTriangle
                          className={`h-4 w-4 ${
                            placement.blocked_by_duplicate ? 'text-red-400' : 'text-amber-400'
                          }`}
                          aria-hidden="true"
                        />
                        <span>
                          {placement.blocked_by_duplicate
                            ? 'Bloqueado por posible duplicado (similitud ≥ 90%)'
                            : 'Posibles historias duplicadas detectadas (similitud ≥ 60%)'}
                        </span>
                      </div>
                      <ul className="mt-2 space-y-1">
                        {placement.duplicates.map((dup) => (
                          <li
                            key={dup.story_id}
                            className="flex items-center justify-between gap-2"
                          >
                            <Link
                              to={projectStoryReaderPath(projectId, dup.story_id)}
                              className="text-blue-300 underline hover:text-blue-200"
                            >
                              {dup.title}
                            </Link>
                            <Badge tone={dup.similarity >= 0.9 ? 'red' : 'amber'}>
                              {Math.round(dup.similarity * 100)}%
                            </Badge>
                          </li>
                        ))}
                      </ul>
                      {placement.blocked_by_duplicate &&
                      canModifyActive &&
                      activeDraft.status !== 'CONFIRMED' &&
                      activeDraft.status !== 'IMPORTED' ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={busy}
                            onClick={() => void handleConfirm(true)}
                          >
                            {DESIGN_INTAKE_MESSAGES.importAnyway}
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            disabled={busy}
                            onClick={() => void handleDiscard()}
                          >
                            {DESIGN_INTAKE_MESSAGES.discardDraft}
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <p className="text-[#9CA3AF]">
                      No se encontraron historias duplicadas en este proyecto.
                    </p>
                  )}
                </div>
              ) : null}
            </Card>
          </div>
        ) : null}
      </div>

      {/* HU_DN_10_139 Pre-import batch confirmation modal */}
      {importModalOpen ? (
        <ProjectModal
          title="Confirmar importación al backlog"
          onClose={() => setImportModalOpen(false)}
          footer={
            <>
              <Button type="button" variant="ghost" onClick={() => setImportModalOpen(false)}>
                {DESIGN_INTAKE_MESSAGES.cancel}
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={busy}
                onClick={() => void handleConfirmImport()}
              >
                {busy ? 'Importando…' : 'Confirmar importación'}
              </Button>
            </>
          }
        >
          <div className="space-y-4 text-sm text-[#D1D5DB]">
            <p>
              Se importarán los borradores confirmados seleccionados mediante el backlog del
              proyecto:
            </p>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-white/10 bg-[#161722] p-3">
                <p className="text-xl font-bold text-[#F9FAFB]">{selectedImportDrafts.length}</p>
                <p className="text-xs text-[#9CA3AF]">Historias</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#161722] p-3">
                <p className="text-xl font-bold text-[#F9FAFB]">{totalTasksToCreate}</p>
                <p className="text-xs text-[#9CA3AF]">Tareas técnicas</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#161722] p-3">
                <p className="text-xl font-bold text-[#F9FAFB]">{newEpicsToCreate}</p>
                <p className="text-xs text-[#9CA3AF]">Épicas nuevas</p>
              </div>
            </div>
          </div>
        </ProjectModal>
      ) : null}
    </div>
  );
}
