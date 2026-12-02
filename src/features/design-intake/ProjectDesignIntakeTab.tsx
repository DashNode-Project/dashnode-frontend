import { FileImage, Layers, Plus, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Badge, Card, SectionHeader } from '@/components/ui/demo-ui';
import { useAuth } from '@/features/auth/AuthContext';
import { useProjectWorkspace } from '@/features/projects/ProjectWorkspaceContext';
import { ApiError, isTechnicalFailure } from '@/lib/api/errors';
import { useToast } from '@/lib/toast/ToastProvider';
import {
  generateStoryDrafts,
  getDesignAnalysis,
  listDesignUploads,
  listStoryDrafts,
  rejectDesignAnalysis,
  startDesignAnalysis,
  uploadDesignImages,
  validateDesignAnalysis,
} from './api';
import { AnalysisView } from './components/AnalysisView';
import { DraftsReviewPanel } from './components/DraftsReviewPanel';
import { UploadDesignPanel } from './components/UploadDesignPanel';
import { DESIGN_INTAKE_MESSAGES } from './messages';
import type { DesignAnalysisDetail, DesignUploadListItem, StoryDraft } from './types';

export default function ProjectDesignIntakeTab() {
  const { projectId = '' } = useParams();
  const { user } = useAuth();
  const { canManage } = useProjectWorkspace();
  const { showToast } = useToast();

  const canValidateOrImport = canManage || user?.role === 'admin' || user?.role === 'manager';

  const [uploads, setUploads] = useState<DesignUploadListItem[]>([]);
  const [loadingUploads, setLoadingUploads] = useState(true);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [activeUploadId, setActiveUploadId] = useState<string | null>(null);
  const activeUploadIdRef = useRef<string | null>(null);
  const [activeAnalysis, setActiveAnalysis] = useState<DesignAnalysisDetail | null>(null);
  const [drafts, setDrafts] = useState<StoryDraft[]>([]);
  const [traceCoverage, setTraceCoverage] = useState(0);
  const [confirmedCount, setConfirmedCount] = useState(0);
  const [busy, setBusy] = useState(false);

  const selectUploadId = useCallback((id: string | null) => {
    activeUploadIdRef.current = id;
    setActiveUploadId(id);
  }, []);

  const refreshUploads = useCallback(async () => {
    if (!projectId) return;
    setLoadingUploads(true);
    try {
      const res = await listDesignUploads(projectId);
      setUploads(res.items);
      if (!activeUploadIdRef.current && res.items[0]) {
        selectUploadId(res.items[0].upload_id);
        if (res.items[0].latest_analysis_id) {
          const detail = await getDesignAnalysis(projectId, res.items[0].latest_analysis_id);
          setActiveAnalysis(detail);
        }
      }
    } catch (err) {
      showToast(
        err instanceof ApiError && !isTechnicalFailure(err)
          ? err.message
          : DESIGN_INTAKE_MESSAGES.loadFailure,
        'error',
      );
    } finally {
      setLoadingUploads(false);
    }
  }, [projectId, selectUploadId, showToast]);

  const refreshDrafts = useCallback(
    async (analysisId?: string) => {
      const targetId = analysisId ?? activeAnalysis?.analysis_id;
      if (!projectId || !targetId) return;
      try {
        const res = await listStoryDrafts(projectId, targetId);
        setDrafts(res.items);
        setTraceCoverage(res.trace_coverage_percent);
        setConfirmedCount(res.confirmed_count);
      } catch {
        setDrafts([]);
      }
    },
    [projectId, activeAnalysis?.analysis_id],
  );

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await listDesignUploads(projectId);
        if (cancelled) return;
        setUploads(res.items);
        if (res.items[0]) {
          if (!activeUploadIdRef.current) {
            selectUploadId(res.items[0].upload_id);
          }
          if (res.items[0].latest_analysis_id) {
            const detail = await getDesignAnalysis(projectId, res.items[0].latest_analysis_id);
            if (!cancelled) setActiveAnalysis(detail);
          }
        }
      } catch (err) {
        if (!cancelled) {
          showToast(
            err instanceof ApiError && !isTechnicalFailure(err)
              ? err.message
              : DESIGN_INTAKE_MESSAGES.loadFailure,
            'error',
          );
        }
      } finally {
        if (!cancelled) setLoadingUploads(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId, selectUploadId, showToast]);

  const pollingAnalysisId =
    activeAnalysis &&
    (activeAnalysis.status === 'PENDING' || activeAnalysis.status === 'PROCESSING')
      ? activeAnalysis.analysis_id
      : null;

  // Poll analysis when PENDING or PROCESSING (2s interval with backoff)
  useEffect(() => {
    if (!projectId || !pollingAnalysisId) {
      return;
    }
    let cancelled = false;
    let delay = 2000;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const poll = async () => {
      try {
        const updated = await getDesignAnalysis(projectId, pollingAnalysisId);
        if (cancelled) return;
        setActiveAnalysis(updated);
        if (updated.status === 'DONE') {
          showToast(DESIGN_INTAKE_MESSAGES.analysisReady, 'success');
          void refreshUploads();
          return;
        }
        if (updated.status === 'FAILED') {
          showToast(updated.error_message ?? DESIGN_INTAKE_MESSAGES.technicalFailure, 'error');
          void refreshUploads();
          return;
        }
        delay = Math.min(delay + 1000, 6000);
        timer = setTimeout(() => void poll(), delay);
      } catch {
        if (!cancelled) {
          delay = Math.min(delay + 1500, 8000);
          timer = setTimeout(() => void poll(), delay);
        }
      }
    };

    timer = setTimeout(() => void poll(), delay);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [projectId, pollingAnalysisId, showToast, refreshUploads]);

  useEffect(() => {
    const targetId = activeAnalysis?.status === 'DONE' ? activeAnalysis.analysis_id : null;
    if (!projectId || !targetId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await listStoryDrafts(projectId, targetId);
        if (cancelled) return;
        setDrafts(res.items);
        setTraceCoverage(res.trace_coverage_percent);
        setConfirmedCount(res.confirmed_count);
      } catch {
        if (!cancelled) setDrafts([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId, activeAnalysis?.analysis_id, activeAnalysis?.status]);

  const handleSelectUpload = async (item: DesignUploadListItem) => {
    selectUploadId(item.upload_id);
    setShowUploadForm(false);
    setDrafts([]);
    setTraceCoverage(0);
    setConfirmedCount(0);
    if (item.latest_analysis_id) {
      try {
        const detail = await getDesignAnalysis(projectId, item.latest_analysis_id);
        setActiveAnalysis(detail);
      } catch {
        setActiveAnalysis(null);
      }
    } else {
      setActiveAnalysis(null);
    }
  };

  const handleTriggerAnalysis = async (uploadId: string, forceNew = false) => {
    setBusy(true);
    try {
      const started = await startDesignAnalysis(projectId, uploadId, forceNew);
      showToast(started.message, 'info');
      setDrafts([]);
      setTraceCoverage(0);
      setConfirmedCount(0);
      const detail = await getDesignAnalysis(projectId, started.analysis_id);
      setActiveAnalysis(detail);
      await refreshUploads();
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

  const handleUploadSubmit = async ({
    files,
    title,
    confirmed,
    analyzeImmediately,
  }: {
    files: File[];
    title: string;
    confirmed: boolean;
    analyzeImmediately: boolean;
  }) => {
    setBusy(true);
    try {
      const uploaded = await uploadDesignImages(projectId, files, title, confirmed);
      showToast(uploaded.message, 'success');
      setShowUploadForm(false);
      selectUploadId(uploaded.upload_id);
      setActiveAnalysis(null);
      setDrafts([]);
      setTraceCoverage(0);
      setConfirmedCount(0);
      await refreshUploads();
      if (analyzeImmediately) {
        await handleTriggerAnalysis(uploaded.upload_id, false);
      }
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

  const handleValidate = async () => {
    if (!activeAnalysis) return;
    setBusy(true);
    try {
      const res = await validateDesignAnalysis(projectId, activeAnalysis.analysis_id);
      showToast(res.message, 'success');
      const updated = await getDesignAnalysis(projectId, activeAnalysis.analysis_id);
      setActiveAnalysis(updated);
      await refreshUploads();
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

  const handleReject = async () => {
    if (!activeAnalysis) return;
    setBusy(true);
    try {
      const res = await rejectDesignAnalysis(projectId, activeAnalysis.analysis_id);
      showToast(res.message, 'info');
      const updated = await getDesignAnalysis(projectId, activeAnalysis.analysis_id);
      setActiveAnalysis(updated);
      await refreshUploads();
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

  const handleGenerateDrafts = async () => {
    if (!activeAnalysis) return;
    setBusy(true);
    try {
      const res = await generateStoryDrafts(projectId, activeAnalysis.analysis_id);
      showToast(res.message, 'success');
      await refreshDrafts(activeAnalysis.analysis_id);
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

  const activeUpload = uploads.find((u) => u.upload_id === activeUploadId) ?? null;

  return (
    <div className="space-y-6">
      <SectionHeader
        title={DESIGN_INTAKE_MESSAGES.title}
        subtitle={DESIGN_INTAKE_MESSAGES.subtitle}
        action={
          <Button
            type="button"
            variant="primary"
            onClick={() => setShowUploadForm((prev) => !prev)}
          >
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {DESIGN_INTAKE_MESSAGES.uploadButton}
          </Button>
        }
      />

      {showUploadForm ? (
        <UploadDesignPanel
          busy={busy}
          onSubmit={handleUploadSubmit}
          onCancel={() => setShowUploadForm(false)}
        />
      ) : null}

      {/* Uploads history bar */}
      <Card className="border-white/10 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#F9FAFB]">
            <FileImage className="h-4 w-4 text-blue-400" aria-hidden="true" />
            Cargas de diseño del proyecto
          </h2>
          {loadingUploads ? <span className="text-xs text-[#9CA3AF]">Cargando…</span> : null}
        </div>

        {uploads.length === 0 && !loadingUploads ? (
          <p className="text-xs text-[#9CA3AF]">
            Todavía no se han cargado diseños. Usa “{DESIGN_INTAKE_MESSAGES.uploadButton}” para
            comenzar.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {uploads.map((item) => {
              const selected = item.upload_id === activeUploadId;
              return (
                <button
                  key={item.upload_id}
                  type="button"
                  onClick={() => void handleSelectUpload(item)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    selected
                      ? 'border-blue-500/60 bg-blue-500/15 text-[#F9FAFB]'
                      : 'border-white/10 bg-[#161722] text-[#D1D5DB] hover:border-white/20'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                  <span className="font-medium">
                    {item.title || `Carga ${item.upload_id.slice(0, 8)}`}
                  </span>
                  <Badge tone="neutral">{item.image_count} img</Badge>
                  {item.latest_validation_status === 'VALIDATED' ? (
                    <Badge tone="green">Validado</Badge>
                  ) : item.latest_analysis_status ? (
                    <Badge tone="blue">{item.latest_analysis_status}</Badge>
                  ) : (
                    <Badge tone="amber">Sin analizar</Badge>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {activeUpload && !activeAnalysis ? (
          <div className="mt-4 flex items-center justify-between rounded-lg border border-white/10 bg-[#161722] p-3">
            <span className="text-xs text-[#D1D5DB]">
              Carga lista con {activeUpload.image_count} imagen(es). Inicia el análisis visual para
              detectar pantallas y componentes.
            </span>
            <Button
              type="button"
              variant="primary"
              disabled={busy}
              onClick={() => void handleTriggerAnalysis(activeUpload.upload_id, false)}
            >
              <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {DESIGN_INTAKE_MESSAGES.analyzeButton}
            </Button>
          </div>
        ) : null}
      </Card>

      {activeAnalysis ? (
        <AnalysisView
          analysis={activeAnalysis}
          canValidate={canValidateOrImport}
          busyAction={busy}
          onValidate={handleValidate}
          onReject={handleReject}
          onGenerateDrafts={handleGenerateDrafts}
          onRetryAnalysis={() =>
            activeUpload ? handleTriggerAnalysis(activeUpload.upload_id, true) : Promise.resolve()
          }
        />
      ) : null}

      {activeAnalysis &&
      activeAnalysis.status === 'DONE' &&
      drafts.length > 0 &&
      drafts[0]?.analysis_id === activeAnalysis.analysis_id ? (
        <DraftsReviewPanel
          projectId={projectId}
          drafts={drafts}
          traceCoveragePercent={traceCoverage}
          confirmedCount={confirmedCount}
          canImport={canValidateOrImport}
          canManageAll={canValidateOrImport}
          currentUserId={user?.id ?? ''}
          onRefreshDrafts={() => refreshDrafts(activeAnalysis.analysis_id)}
        />
      ) : null}
    </div>
  );
}
