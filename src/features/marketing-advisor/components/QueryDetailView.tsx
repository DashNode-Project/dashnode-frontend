import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Lock,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/demo-ui';
import { ProjectModal } from '@/features/projects/ProjectModal';
import { resolveSignedMediaUrl } from '../api';
import { MARKETING_MESSAGES, MARKETING_STATUS_LABELS } from '../messages';
import type {
  CompletedFeatureItem,
  ContextPreviewResponse,
  MarketingLanguage,
  MarketingQueryDetailResponse,
} from '../types';

interface QueryDetailViewProps {
  query: MarketingQueryDetailResponse;
  completedFeatures: CompletedFeatureItem[];
  preselectedStoryId?: string | null;
  busy: boolean;
  onPreviewContext: (storyIds: string[]) => Promise<ContextPreviewResponse | null>;
  onConfirmContext: (storyIds: string[]) => Promise<void>;
  onAnalyzeAssets: () => Promise<void>;
  onGenerateSuggestion: (opts: {
    language: MarketingLanguage;
    includeReferences: boolean;
    productType: string;
    sector: string;
  }) => Promise<void>;
  onAcknowledgeCompliance: () => Promise<void>;
  onCopyMarkdown: () => Promise<void>;
  onDownloadMarkdown: () => Promise<void>;
  onDeleteQuery: () => Promise<void>;
}

export function QueryDetailView({
  query,
  completedFeatures,
  preselectedStoryId,
  busy,
  onPreviewContext,
  onConfirmContext,
  onAnalyzeAssets,
  onGenerateSuggestion,
  onAcknowledgeCompliance,
  onCopyMarkdown,
  onDownloadMarkdown,
  onDeleteQuery,
}: QueryDetailViewProps) {
  const [selectedStories, setSelectedStories] = useState<string[]>(() =>
    preselectedStoryId &&
    completedFeatures.some((f) => f.story_id === preselectedStoryId) &&
    !query.context_snapshot
      ? [preselectedStoryId]
      : [],
  );
  const [preview, setPreview] = useState<ContextPreviewResponse | null>(null);
  const [suggestLanguage, setSuggestLanguage] = useState<MarketingLanguage>(query.language);
  const [includeReferences, setIncludeReferences] = useState(false);
  const [productType, setProductType] = useState('');
  const [sector, setSector] = useState('');
  const [ackChecked, setAckChecked] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const toggleStory = (storyId: string) => {
    setPreview(null);
    setSelectedStories((prev) => {
      if (prev.includes(storyId)) return prev.filter((id) => id !== storyId);
      if (prev.length >= 10) return prev;
      return [...prev, storyId];
    });
  };

  const handlePreview = async () => {
    if (selectedStories.length === 0) return;
    const res = await onPreviewContext(selectedStories);
    if (res) setPreview(res);
  };

  const needsContextConfirm = query.mode === 'PROJECT_CONTEXT' && !query.context_snapshot;
  const suggestion = query.suggestion;
  const canExport = Boolean(suggestion && query.acknowledged_by_current_user);

  return (
    <div className="space-y-4">
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <span>{MARKETING_MESSAGES.unverifiedBanner}</span>
      </div>

      {/* Header & brief */}
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">
                {query.mode === 'PROJECT_CONTEXT' ? 'Con contexto del proyecto' : 'Solo multimedia'}
              </Badge>
              <Badge tone="violet">{query.language.toUpperCase()}</Badge>
              <Badge tone={query.status === 'SUGGESTED' ? 'green' : 'neutral'}>
                {MARKETING_STATUS_LABELS[query.status] ?? query.status}
              </Badge>
              {query.brief_pii_redacted && <Badge tone="amber">Datos personales redactados</Badge>}
            </div>
            <p className="text-xs text-[#9CA3AF]">
              Creada por <span className="text-[#E5E7EB]">{query.author_name}</span> ·{' '}
              {new Date(query.created_at).toLocaleString('es-CO')}
            </p>
          </div>
          {query.can_delete && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowDeleteModal(true)}
              disabled={busy}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5 text-red-400" />
              Eliminar
            </Button>
          )}
        </div>
        <p className="mt-3 whitespace-pre-wrap rounded-lg border border-white/10 bg-[#1E1F2B] p-3 text-sm text-[#E5E7EB]">
          {query.brief}
        </p>
      </Card>

      {/* Step 1: Uploaded assets & visual/video analysis (HU_DN_11_142) */}
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">1. Adjuntos y análisis visual</h3>
            <p className="text-xs text-[#9CA3AF]">
              Inspecciona el mensaje implícito, tono, texto visible (redactado) y fotogramas de
              video.
            </p>
          </div>
          <Button type="button" onClick={onAnalyzeAssets} disabled={busy}>
            <Eye className="mr-1.5 h-4 w-4" />
            {query.asset_analyses.length > 0 ? 'Reanalizar adjuntos' : 'Analizar adjuntos'}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {query.assets.map((asset) => {
            const analysis = query.asset_analyses.find((a) => a.asset_id === asset.id);
            const mediaUrl = resolveSignedMediaUrl(asset.signed_url);
            return (
              <div
                key={asset.id}
                className="flex flex-col overflow-hidden rounded-lg border border-white/10 bg-[#1E1F2B]"
              >
                <div className="flex h-36 items-center justify-center bg-[#0B0C10]">
                  {asset.asset_kind === 'VIDEO' ? (
                    <video
                      src={mediaUrl}
                      controls
                      preload="metadata"
                      className="h-full w-full object-contain"
                    >
                      <track kind="captions" />
                    </video>
                  ) : (
                    <img
                      src={asset.thumb_url ? resolveSignedMediaUrl(asset.thumb_url) : mediaUrl}
                      alt={asset.filename}
                      className="h-full w-full object-contain"
                    />
                  )}
                </div>
                <div className="flex-1 space-y-2 p-3 text-xs">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-medium text-white">{asset.filename}</span>
                    <Badge tone={asset.asset_kind === 'VIDEO' ? 'violet' : 'blue'}>
                      {asset.asset_kind === 'VIDEO'
                        ? `${asset.duration_seconds ?? '?'}s · ${asset.frame_count}f`
                        : `${asset.width ?? '?'}×${asset.height ?? '?'}`}
                    </Badge>
                  </div>

                  {analysis && (
                    <div className="space-y-1.5 border-t border-white/10 pt-2 text-[#D1D5DB]">
                      <div className="flex flex-wrap gap-1">
                        {analysis.reused && <Badge tone="teal">Reutilizado por hash</Badge>}
                        {analysis.injection_flagged && (
                          <Badge tone="red">Prompt injection mitigado</Badge>
                        )}
                      </div>
                      {analysis.result.description && (
                        <p>
                          <strong className="text-white">Descripción:</strong>{' '}
                          {analysis.result.description}
                        </p>
                      )}
                      {analysis.result.implicit_message && (
                        <p>
                          <strong className="text-white">Mensaje implícito:</strong>{' '}
                          {analysis.result.implicit_message}
                        </p>
                      )}
                      {analysis.result.tone && (
                        <p>
                          <strong className="text-white">Tono:</strong> {analysis.result.tone}
                        </p>
                      )}
                      {analysis.result.apparent_audience && (
                        <p>
                          <strong className="text-white">Público aparente (Hipótesis):</strong>{' '}
                          {analysis.result.apparent_audience.description}
                        </p>
                      )}
                      {analysis.result.visible_text && analysis.result.visible_text.length > 0 && (
                        <p>
                          <strong className="text-white">Texto visible:</strong>{' '}
                          {analysis.result.visible_text.join(' · ')}
                        </p>
                      )}
                      {analysis.result.frame_references &&
                        analysis.result.frame_references.length > 0 && (
                          <div>
                            <strong className="text-white">Fotogramas clave:</strong>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-[#9CA3AF]">
                              {analysis.result.frame_references.slice(0, 5).map((fr) => (
                                <li key={`${fr.second}-${fr.note}`}>
                                  s{fr.second}: {fr.note}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Step 2: Project Context Selection & Immutable Snapshot (HU_DN_11_141) */}
      {query.mode === 'PROJECT_CONTEXT' && (
        <Card className="p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                2. Contexto del proyecto (funcionalidades terminadas)
              </h3>
              <p className="text-xs text-[#9CA3AF]">
                Solo se incluyen historias de usuario con todas sus tareas terminadas. Máximo 10
                historias y 12 000 caracteres.
              </p>
            </div>
            {query.context_snapshot && (
              <Badge tone="green">
                <Lock className="mr-1 inline h-3 w-3" />
                Snapshot inmutable confirmado
              </Badge>
            )}
          </div>

          {query.context_snapshot ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
                <span>{query.context_snapshot.story_ids.length} funcionalidad(es)</span>
                <span>·</span>
                <span>{query.context_snapshot.char_count} caracteres</span>
                {query.context_snapshot.pii_redacted && (
                  <Badge tone="amber">PII redactado automáticamente</Badge>
                )}
              </div>
              <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/10 bg-[#161724] p-3 text-xs text-[#D1D5DB]">
                {query.context_snapshot.rendered_text}
              </pre>
            </div>
          ) : completedFeatures.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#1E1F2B] p-4 text-xs text-[#9CA3AF]">
              Este proyecto aún no tiene funcionalidades terminadas elegibles (todas sus tareas en
              estado DONE).
            </div>
          ) : (
            <div className="space-y-3">
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {completedFeatures.map((feat) => {
                  const checked = selectedStories.includes(feat.story_id);
                  return (
                    <label
                      key={feat.story_id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs transition ${
                        checked
                          ? 'border-blue-500/50 bg-blue-500/10 text-white'
                          : 'border-white/10 bg-[#1E1F2B] text-[#D1D5DB]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStory(feat.story_id)}
                        className="mt-0.5 h-4 w-4 rounded border-white/20"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-white">{feat.title}</div>
                        <div className="mt-0.5 text-[11px] text-[#9CA3AF]">
                          Como {feat.user_role} — {feat.reason}
                        </div>
                        {feat.sprint_name && (
                          <span className="mt-1 inline-block text-[10px] text-blue-300">
                            Sprint: {feat.sprint_name}
                          </span>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handlePreview}
                  disabled={busy || selectedStories.length === 0}
                >
                  Ver vista previa exacta ({selectedStories.length})
                </Button>
                <Button
                  type="button"
                  onClick={() => onConfirmContext(selectedStories)}
                  disabled={busy || selectedStories.length === 0}
                >
                  <CheckCircle2 className="mr-1.5 h-4 w-4" />
                  Confirmar contexto (inmutable)
                </Button>
              </div>

              {preview && (
                <div className="rounded-lg border border-blue-500/30 bg-[#161724] p-3 text-xs">
                  <div className="mb-1.5 flex items-center justify-between text-[#9CA3AF]">
                    <span>Texto exacto que se enviará al servicio de IA:</span>
                    <span>
                      {preview.char_count}/{preview.max_chars} caracteres
                    </span>
                  </div>
                  <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap text-[#E5E7EB]">
                    {preview.rendered_text}
                  </pre>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {/* Step 3: Generate Bilingual Suggestion & Market References (HU_DN_11_143 & 144) */}
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">
              {query.mode === 'PROJECT_CONTEXT' ? '3.' : '2.'} Sugerencia de campaña bilingüe
            </h3>
            <p className="text-xs text-[#9CA3AF]">
              Sin montos monetarios ni fechas absolutas de calendario (MKT-10). Mezcla de canales =
              100%.
            </p>
          </div>
        </div>

        {!suggestion && (
          <div className="space-y-3 rounded-lg border border-white/10 bg-[#161724] p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label
                  htmlFor="suggest-lang"
                  className="mb-1 block text-xs font-medium text-[#D1D5DB]"
                >
                  Idioma de salida
                </label>
                <select
                  id="suggest-lang"
                  value={suggestLanguage}
                  onChange={(e) => setSuggestLanguage(e.target.value as MarketingLanguage)}
                  className="w-full rounded-lg border border-white/10 bg-[#1E1F2B] px-3 py-2 text-xs text-white"
                >
                  <option value="es">Español (es)</option>
                  <option value="en">English (en)</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="mkt-product-type"
                  className="mb-1 block text-xs font-medium text-[#D1D5DB]"
                >
                  Tipo de producto (opcional para referencias)
                </label>
                <input
                  id="mkt-product-type"
                  type="text"
                  value={productType}
                  onChange={(e) => setProductType(e.target.value)}
                  placeholder="Ej: SaaS gestión ágil"
                  className="w-full rounded-lg border border-white/10 bg-[#1E1F2B] px-3 py-2 text-xs text-white placeholder:text-[#6B7280]"
                />
              </div>
              <div>
                <label
                  htmlFor="mkt-sector"
                  className="mb-1 block text-xs font-medium text-[#D1D5DB]"
                >
                  Sector (opcional para referencias)
                </label>
                <input
                  id="mkt-sector"
                  type="text"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  placeholder="Ej: tecnología B2B"
                  className="w-full rounded-lg border border-white/10 bg-[#1E1F2B] px-3 py-2 text-xs text-white placeholder:text-[#6B7280]"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#D1D5DB]">
              <input
                type="checkbox"
                checked={includeReferences}
                onChange={(e) => setIncludeReferences(e.target.checked)}
                className="h-4 w-4 rounded border-white/20"
              />
              <span>
                Incluir referencias públicas de mercado (máx. 3 URLs HTTPS verificadas, sin enviar
                el brief ni datos privados)
              </span>
            </label>

            {needsContextConfirm && (
              <p className="text-xs text-amber-300">
                Confirma primero el snapshot inmutable de funcionalidades terminadas para generar la
                sugerencia.
              </p>
            )}

            <Button
              type="button"
              onClick={() =>
                onGenerateSuggestion({
                  language: suggestLanguage,
                  includeReferences,
                  productType,
                  sector,
                })
              }
              disabled={busy || needsContextConfirm}
            >
              <Sparkles className="mr-1.5 h-4 w-4" />
              {busy ? 'Generando sugerencia…' : 'Generar sugerencia de campaña'}
            </Button>
          </div>
        )}

        {suggestion && (
          <div className="space-y-4">
            {/* Summary */}
            <div className="rounded-lg border border-white/10 bg-[#1E1F2B] p-4">
              <div className="mb-1.5 flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-blue-300">
                  {suggestion.language === 'en' ? 'Summary' : 'Resumen'}
                </h4>
                <Badge tone="neutral">{suggestion.model_id ?? 'IA'}</Badge>
              </div>
              <p className="text-sm text-[#E5E7EB]">{suggestion.content.summary}</p>
            </div>

            {/* Value proposition */}
            {suggestion.content.value_proposition && (
              <div className="rounded-lg border border-white/10 bg-[#1E1F2B] p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-300">
                  {suggestion.language === 'en' ? 'Value Proposition' : 'Propuesta de valor'}
                </h4>
                <p className="mb-2 text-sm font-medium text-white">
                  {suggestion.content.value_proposition.central_statement}
                </p>
                <ul className="space-y-1.5 text-xs text-[#D1D5DB]">
                  {suggestion.content.value_proposition.arguments.map((arg, idx) => (
                    <li key={`${idx}-${arg.text}`} className="flex items-start gap-2">
                      <Badge tone={arg.status === 'verified' ? 'green' : 'amber'}>
                        {arg.status === 'verified' ? 'Dato verificado' : 'Hipótesis'}
                      </Badge>
                      <span>{arg.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Audiences & Channels */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-white/10 bg-[#1E1F2B] p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-300">
                  {suggestion.language === 'en' ? 'Audiences' : 'Audiencias'}
                </h4>
                <div className="space-y-2.5 text-xs">
                  {suggestion.content.audiences.map((aud) => (
                    <div key={aud.segment} className="rounded-md bg-[#12131C] p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">{aud.segment}</span>
                        <Badge tone="amber">Hipótesis</Badge>
                      </div>
                      <p className="mt-1 text-[#9CA3AF]">{aud.rationale}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#1E1F2B] p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-300">
                  {suggestion.language === 'en' ? 'Channel Mix (100%)' : 'Mezcla de canales (100%)'}
                </h4>
                <div className="space-y-2.5 text-xs">
                  {suggestion.content.channels.map((ch) => (
                    <div key={ch.channel}>
                      <div className="flex items-center justify-between text-[#E5E7EB]">
                        <span className="font-medium">{ch.channel}</span>
                        <span className="font-semibold text-blue-300">{ch.share_percent}%</span>
                      </div>
                      <div className="my-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-blue-500"
                          style={{ width: `${Math.min(100, Math.max(0, ch.share_percent))}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-[#9CA3AF]">{ch.rationale}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Channel Messages */}
            <div className="rounded-lg border border-white/10 bg-[#1E1F2B] p-4">
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-300">
                {suggestion.language === 'en' ? 'Channel Messages' : 'Mensajes por canal'}
              </h4>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {suggestion.content.channel_messages.map((msg, idx) => (
                  <div
                    key={`${msg.channel}-${idx}`}
                    className="space-y-1 rounded-md border border-white/10 bg-[#12131C] p-3 text-xs"
                  >
                    <Badge tone="violet">{msg.channel}</Badge>
                    <div className="font-semibold text-white">{msg.headline}</div>
                    <p className="text-[#D1D5DB]">{msg.body}</p>
                    <div className="pt-1 text-blue-300">CTA: {msg.cta}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Creative Pieces & Relative Calendar */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-white/10 bg-[#1E1F2B] p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-300">
                  {suggestion.language === 'en' ? 'Creative Pieces' : 'Piezas creativas'}
                </h4>
                <div className="space-y-2 text-xs">
                  {suggestion.content.creative_pieces.map((piece, idx) => (
                    <div key={`${piece.format}-${idx}`} className="rounded-md bg-[#12131C] p-2.5">
                      <div className="font-semibold text-white">
                        {piece.format}
                        {piece.max_duration_seconds ? ` (máx. ${piece.max_duration_seconds}s)` : ''}
                      </div>
                      <p className="mt-1 text-[#D1D5DB]">{piece.scenes_or_content}</p>
                      <p className="mt-1 text-[11px] text-blue-300">
                        Texto en pantalla: {piece.on_screen_text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#1E1F2B] p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-300">
                  {suggestion.language === 'en' ? 'Relative Calendar' : 'Calendario relativo'}
                </h4>
                <div className="space-y-2 text-xs">
                  {suggestion.content.relative_calendar.map((phase, idx) => (
                    <div key={`${phase.offset}-${idx}`} className="rounded-md bg-[#12131C] p-2.5">
                      <div className="flex items-center gap-2">
                        <Badge tone="teal">{phase.offset}</Badge>
                        <span className="font-semibold text-white">{phase.phase}</span>
                      </div>
                      <ul className="mt-1 list-disc pl-4 text-[#D1D5DB]">
                        {phase.activities.map((act) => (
                          <li key={act}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* KPIs & Risks */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-white/10 bg-[#1E1F2B] p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-300">
                  KPIs
                </h4>
                <div className="space-y-2 text-xs">
                  {suggestion.content.kpis.map((kpi) => (
                    <div key={kpi.metric} className="rounded-md bg-[#12131C] p-2.5">
                      <div className="font-semibold text-white">{kpi.metric}</div>
                      <p className="text-[#D1D5DB]">{kpi.definition}</p>
                      <p className="text-[11px] text-[#9CA3AF]">
                        Medición: {kpi.measurement_method} · Base: {kpi.baseline}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#1E1F2B] p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-300">
                  {suggestion.language === 'en' ? 'Risks' : 'Riesgos'}
                </h4>
                <ul className="list-disc space-y-1 pl-4 text-xs text-[#D1D5DB]">
                  {suggestion.content.risks.map((risk) => (
                    <li key={risk}>{risk}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Public References (HU_DN_11_144) */}
            {suggestion.references_requested && (
              <div className="rounded-lg border border-white/10 bg-[#1E1F2B] p-4">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-300">
                  Referencias públicas de mercado
                </h4>
                {suggestion.references.length > 0 ? (
                  <div className="space-y-2 text-xs">
                    {suggestion.references.map((ref) => (
                      <div key={ref.url} className="rounded-md bg-[#12131C] p-3">
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-blue-400 hover:underline"
                        >
                          {ref.title}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <div className="text-[11px] text-[#9CA3AF]">
                          {ref.source}
                          {ref.published_at ? ` · ${ref.published_at}` : ''} · Sección:{' '}
                          {ref.section}
                        </div>
                        <p className="mt-1 text-[#D1D5DB]">{ref.summary}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#9CA3AF]">
                    Referencias públicas no disponibles temporalmente; la sugerencia se generó sin
                    ellas.
                  </p>
                )}
              </div>
            )}

            {/* Compliance Validator & Mandatory Acknowledgement + Markdown Export (HU_DN_11_145) */}
            <div className="rounded-xl border border-white/15 bg-[#161724] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-400" />
                  <h4 className="text-sm font-semibold text-white">
                    Validación de cumplimiento ({suggestion.compliance_rules_version})
                  </h4>
                </div>
                <Badge tone={suggestion.high_severity_count > 0 ? 'red' : 'green'}>
                  {suggestion.compliance_findings.length} hallazgo(s) ·{' '}
                  {suggestion.high_severity_count} alta severidad
                </Badge>
              </div>

              {suggestion.compliance_findings.length > 0 ? (
                <div className="mb-4 space-y-2 text-xs">
                  {suggestion.compliance_findings.map((finding, idx) => (
                    <div
                      key={`${finding.rule_code}-${idx}`}
                      className="rounded-lg border border-white/10 bg-[#1E1F2B] p-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            finding.severity === 'HIGH'
                              ? 'red'
                              : finding.severity === 'MEDIUM'
                                ? 'amber'
                                : 'neutral'
                          }
                        >
                          {finding.severity}
                        </Badge>
                        <span className="font-semibold text-white">{finding.rule_label}</span>
                        <span className="text-[11px] text-[#9CA3AF]">({finding.section})</span>
                      </div>
                      <p className="mt-1 text-[#D1D5DB]">«{finding.excerpt}»</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mb-4 text-xs text-emerald-300">
                  Sin hallazgos automáticos de cumplimiento. Confirma tu revisión para exportar.
                </p>
              )}

              {!query.acknowledged_by_current_user ? (
                <div className="space-y-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                  <label className="flex cursor-pointer items-start gap-2 text-xs text-[#E5E7EB]">
                    <input
                      type="checkbox"
                      checked={ackChecked}
                      onChange={(e) => setAckChecked(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-white/20"
                    />
                    <span>{MARKETING_MESSAGES.complianceAckCheckbox}</span>
                  </label>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-amber-200">
                      {MARKETING_MESSAGES.complianceAckRequiredHint}
                    </span>
                    <Button
                      type="button"
                      onClick={onAcknowledgeCompliance}
                      disabled={busy || !ackChecked}
                    >
                      Registrar reconocimiento
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mb-3 flex items-center gap-2 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Reconocimiento de cumplimiento registrado. Exportación habilitada.</span>
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onCopyMarkdown}
                  disabled={busy || !canExport}
                >
                  <Copy className="mr-1.5 h-4 w-4" />
                  Copiar Markdown
                </Button>
                <Button type="button" onClick={onDownloadMarkdown} disabled={busy || !canExport}>
                  <Download className="mr-1.5 h-4 w-4" />
                  Descargar .md
                </Button>
              </div>
            </div>
          </div>
        )}
      </Card>

      {showDeleteModal && (
        <ProjectModal
          title={MARKETING_MESSAGES.deleteModalTitle}
          onClose={() => setShowDeleteModal(false)}
          footer={
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowDeleteModal(false)}
                disabled={busy}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={async () => {
                  await onDeleteQuery();
                  setShowDeleteModal(false);
                }}
                disabled={busy}
              >
                Confirmar eliminación
              </Button>
            </>
          }
        >
          <p className="text-sm text-[#D1D5DB]">{MARKETING_MESSAGES.deleteModalBody}</p>
        </ProjectModal>
      )}
    </div>
  );
}
