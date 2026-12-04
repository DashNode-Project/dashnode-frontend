import { Megaphone, Plus, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Badge, Card, SectionHeader } from '@/components/ui/demo-ui';
import { ApiError, isTechnicalFailure } from '@/lib/api/errors';
import { useToast } from '@/lib/toast/ToastProvider';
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
} from './api';
import { NewMarketingQueryPanel } from './components/NewMarketingQueryPanel';
import { QueryDetailView } from './components/QueryDetailView';
import { MARKETING_MESSAGES, MARKETING_STATUS_LABELS } from './messages';
import type {
  CompletedFeatureItem,
  ContextPreviewResponse,
  MarketingHistoryItemDTO,
  MarketingLanguage,
  MarketingMode,
  MarketingQueryDetailResponse,
} from './types';

function friendlyError(err: unknown, fallback: string): string {
  if (err instanceof ApiError && !isTechnicalFailure(err)) {
    return err.message;
  }
  return fallback;
}

export default function ProjectMarketingTab() {
  const { projectId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const storyFromNotif = searchParams.get('story');
  const { showToast } = useToast();

  const [history, setHistory] = useState<MarketingHistoryItemDTO[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [languageFilter, setLanguageFilter] = useState<MarketingLanguage | ''>('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [completedFeatures, setCompletedFeatures] = useState<CompletedFeatureItem[]>([]);
  const [activeQuery, setActiveQuery] = useState<MarketingQueryDetailResponse | null>(null);
  const [showNewForm, setShowNewForm] = useState(Boolean(storyFromNotif));
  const [busy, setBusy] = useState(false);

  const loadHistory = useCallback(
    async (targetPage = page, selectFirst = false) => {
      if (!projectId) return;
      setLoadingHistory(true);
      try {
        const res = await listMarketingHistory(projectId, {
          language: languageFilter,
          status: statusFilter,
          page: targetPage,
          pageSize: 20,
        });
        setHistory(res.items);
        setTotalPages(res.total_pages);
        if (selectFirst && !storyFromNotif && res.items[0]) {
          const detail = await getMarketingQuery(projectId, res.items[0].id);
          setActiveQuery(detail);
          setShowNewForm(false);
        }
      } catch (err) {
        showToast(friendlyError(err, MARKETING_MESSAGES.loadFailure), 'error');
      } finally {
        setLoadingHistory(false);
      }
    },
    [projectId, page, languageFilter, statusFilter, storyFromNotif, showToast],
  );

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await listMarketingHistory(projectId, {
          language: languageFilter,
          status: statusFilter,
          page,
          pageSize: 20,
        });
        if (cancelled) return;
        setHistory(res.items);
        setTotalPages(res.total_pages);
        if (!storyFromNotif && !activeQuery && !showNewForm && res.items[0]) {
          const detail = await getMarketingQuery(projectId, res.items[0].id);
          if (!cancelled) {
            setActiveQuery(detail);
            setShowNewForm(false);
          }
        }
      } catch (err) {
        if (!cancelled) {
          showToast(friendlyError(err, MARKETING_MESSAGES.loadFailure), 'error');
        }
      } finally {
        if (!cancelled) setLoadingHistory(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, page, languageFilter, statusFilter]);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await listCompletedFeatures(projectId);
        if (!cancelled) setCompletedFeatures(res.items);
      } catch {
        if (!cancelled) setCompletedFeatures([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const selectQuery = async (queryId: string) => {
    if (!projectId) return;
    setBusy(true);
    try {
      const detail = await getMarketingQuery(projectId, queryId);
      setActiveQuery(detail);
      setShowNewForm(false);
    } catch (err) {
      showToast(friendlyError(err, MARKETING_MESSAGES.loadFailure), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateQuery = async (payload: {
    files: File[];
    brief: string;
    mode: MarketingMode;
    language: MarketingLanguage;
    confirmedSensitiveCheck: boolean;
  }) => {
    if (!projectId) return;
    setBusy(true);
    try {
      const created = await createMarketingQuery(projectId, payload);
      showToast(created.pii_notice ?? created.message, 'success');
      const detail = await getMarketingQuery(projectId, created.query_id);
      setActiveQuery(detail);
      setShowNewForm(false);
      await loadHistory(1, false);
      setPage(1);
    } catch (err) {
      showToast(friendlyError(err, 'No fue posible crear la consulta.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewContext = async (
    storyIds: string[],
  ): Promise<ContextPreviewResponse | null> => {
    if (!projectId || !activeQuery) return null;
    setBusy(true);
    try {
      return await previewContextSnapshot(projectId, activeQuery.id, storyIds);
    } catch (err) {
      showToast(friendlyError(err, 'No fue posible previsualizar el contexto.'), 'error');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmContext = async (storyIds: string[]) => {
    if (!projectId || !activeQuery) return;
    setBusy(true);
    try {
      const res = await confirmContextSnapshot(projectId, activeQuery.id, storyIds);
      showToast(res.message, 'success');
      const updated = await getMarketingQuery(projectId, activeQuery.id);
      setActiveQuery(updated);
      await loadHistory(page, false);
    } catch (err) {
      showToast(friendlyError(err, 'No fue posible confirmar el contexto.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAnalyzeAssets = async () => {
    if (!projectId || !activeQuery) return;
    setBusy(true);
    try {
      const res = await analyzeMarketingAssets(projectId, activeQuery.id);
      showToast(res.message, 'success');
      const updated = await getMarketingQuery(projectId, activeQuery.id);
      setActiveQuery(updated);
      await loadHistory(page, false);
    } catch (err) {
      showToast(friendlyError(err, 'No fue posible analizar los adjuntos.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateSuggestion = async (opts: {
    language: MarketingLanguage;
    includeReferences: boolean;
    productType: string;
    sector: string;
  }) => {
    if (!projectId || !activeQuery) return;
    setBusy(true);
    try {
      const res = await generateMarketingSuggestion(projectId, activeQuery.id, opts);
      showToast(res.references_notice ?? res.message, 'success');
      const updated = await getMarketingQuery(projectId, activeQuery.id);
      setActiveQuery(updated);
      await loadHistory(page, false);
    } catch (err) {
      showToast(friendlyError(err, 'No fue posible generar la sugerencia.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAcknowledge = async () => {
    if (!projectId || !activeQuery) return;
    setBusy(true);
    try {
      const res = await acknowledgeCompliance(projectId, activeQuery.id);
      showToast(res.message, 'success');
      const updated = await getMarketingQuery(projectId, activeQuery.id);
      setActiveQuery(updated);
    } catch (err) {
      showToast(friendlyError(err, 'No fue posible registrar el reconocimiento.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyMarkdown = async () => {
    if (!projectId || !activeQuery) return;
    setBusy(true);
    try {
      const { markdown } = await fetchMarketingMarkdown(projectId, activeQuery.id);
      await navigator.clipboard.writeText(markdown);
      showToast(MARKETING_MESSAGES.markdownCopied, 'success');
    } catch (err) {
      showToast(friendlyError(err, 'No fue posible copiar el Markdown.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadMarkdown = async () => {
    if (!projectId || !activeQuery) return;
    setBusy(true);
    try {
      const { markdown, filename } = await fetchMarketingMarkdown(projectId, activeQuery.id);
      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(MARKETING_MESSAGES.markdownDownloaded, 'success');
    } catch (err) {
      showToast(friendlyError(err, 'No fue posible descargar el archivo Markdown.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteQuery = async () => {
    if (!projectId || !activeQuery) return;
    setBusy(true);
    try {
      const res = await deleteMarketingQuery(projectId, activeQuery.id);
      showToast(res.message, 'success');
      setActiveQuery(null);
      await loadHistory(1, false);
      setPage(1);
    } catch (err) {
      showToast(friendlyError(err, 'No fue posible eliminar la consulta.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title={MARKETING_MESSAGES.title}
        subtitle={MARKETING_MESSAGES.subtitle}
        action={
          <Button
            type="button"
            onClick={() => {
              setShowNewForm(true);
            }}
            disabled={busy}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            {MARKETING_MESSAGES.newQueryButton}
          </Button>
        }
      />

      {storyFromNotif && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-blue-500/35 bg-blue-500/10 px-4 py-3 text-xs text-blue-200"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-blue-400" />
          <span>{MARKETING_MESSAGES.storyDeepLinkBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left column: project history & filters (HU_DN_11_146) */}
        <div className="space-y-3 lg:col-span-4">
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                {MARKETING_MESSAGES.historyTitle}
              </h3>
              <Badge tone="neutral">{history.length}</Badge>
            </div>

            <div className="mb-3 grid grid-cols-2 gap-2">
              <select
                aria-label="Filtrar por idioma"
                value={languageFilter}
                onChange={(e) => {
                  setLanguageFilter(e.target.value as MarketingLanguage | '');
                  setPage(1);
                }}
                className="rounded-lg border border-white/10 bg-[#1E1F2B] px-2 py-1.5 text-xs text-white"
              >
                <option value="">Todos los idiomas</option>
                <option value="es">Español (es)</option>
                <option value="en">English (en)</option>
              </select>
              <select
                aria-label="Filtrar por estado"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-white/10 bg-[#1E1F2B] px-2 py-1.5 text-xs text-white"
              >
                <option value="">Todos los estados</option>
                <option value="DRAFT">Borrador</option>
                <option value="CONTEXT_CONFIRMED">Contexto confirmado</option>
                <option value="ANALYZED">Adjuntos analizados</option>
                <option value="SUGGESTED">Sugerencia lista</option>
              </select>
            </div>

            {loadingHistory ? (
              <p className="py-6 text-center text-xs text-[#9CA3AF]">Cargando consultas…</p>
            ) : history.length === 0 ? (
              <div className="py-8 text-center">
                <Megaphone className="mx-auto mb-2 h-7 w-7 text-[#6B7280]" />
                <p className="text-xs text-[#9CA3AF]">{MARKETING_MESSAGES.historyEmpty}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {history.map((item) => {
                  const selected = !showNewForm && activeQuery?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void selectQuery(item.id)}
                      className={`w-full rounded-lg border p-3 text-left transition ${
                        selected
                          ? 'border-blue-500/60 bg-blue-500/15'
                          : 'border-white/10 bg-[#1E1F2B] hover:border-white/20'
                      }`}
                    >
                      <div className="mb-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone="violet">{item.language.toUpperCase()}</Badge>
                        <Badge tone={item.status === 'SUGGESTED' ? 'green' : 'neutral'}>
                          {MARKETING_STATUS_LABELS[item.status] ?? item.status}
                        </Badge>
                        {item.high_severity_count > 0 && (
                          <Badge tone="red">{item.high_severity_count} alta</Badge>
                        )}
                      </div>
                      <p className="line-clamp-2 text-xs text-[#E5E7EB]">{item.brief_summary}</p>
                      <p className="mt-1 text-[11px] text-[#9CA3AF]">
                        {item.author_name} · {item.asset_count} adjunto(s)
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <div className="mt-3 flex items-center justify-between text-xs text-[#9CA3AF]">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Anterior
                </Button>
                <span>
                  Página {page} de {totalPages}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Siguiente
                </Button>
              </div>
            )}
          </Card>
        </div>

        {/* Right column: create panel or detail view */}
        <div className="lg:col-span-8">
          {showNewForm ? (
            <NewMarketingQueryPanel
              key={storyFromNotif ?? 'new-query'}
              initialMode={storyFromNotif ? 'PROJECT_CONTEXT' : 'IMAGE_ONLY'}
              busy={busy}
              onSubmit={handleCreateQuery}
              onCancel={activeQuery ? () => setShowNewForm(false) : undefined}
            />
          ) : activeQuery ? (
            <QueryDetailView
              key={`${activeQuery.id}-${activeQuery.context_snapshot?.id ?? 'nosnap'}`}
              query={activeQuery}
              completedFeatures={completedFeatures}
              preselectedStoryId={storyFromNotif}
              busy={busy}
              onPreviewContext={handlePreviewContext}
              onConfirmContext={handleConfirmContext}
              onAnalyzeAssets={handleAnalyzeAssets}
              onGenerateSuggestion={handleGenerateSuggestion}
              onAcknowledgeCompliance={handleAcknowledge}
              onCopyMarkdown={handleCopyMarkdown}
              onDownloadMarkdown={handleDownloadMarkdown}
              onDeleteQuery={handleDeleteQuery}
            />
          ) : (
            <Card className="flex flex-col items-center justify-center p-10 text-center">
              <Megaphone className="mb-3 h-10 w-10 text-blue-400" />
              <h3 className="text-base font-semibold text-white">
                Planifica campañas basadas en tu producto real
              </h3>
              <p className="mt-1 max-w-md text-xs text-[#9CA3AF]">
                Sube imágenes o videos propios, selecciona funcionalidades terminadas y obtén una
                propuesta de campaña bilingüe lista para revisión de cumplimiento.
              </p>
              <Button type="button" className="mt-4" onClick={() => setShowNewForm(true)}>
                <Plus className="mr-1.5 h-4 w-4" />
                {MARKETING_MESSAGES.newQueryButton}
              </Button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
