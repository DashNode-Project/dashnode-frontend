import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  HelpCircle,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/demo-ui';
import { resolveSignedMediaUrl } from '../api';
import { DESIGN_INTAKE_MESSAGES } from '../messages';
import type { AnalysisComponent, DesignAnalysisDetail } from '../types';

interface AnalysisViewProps {
  analysis: DesignAnalysisDetail;
  canValidate: boolean;
  busyAction: boolean;
  onValidate: () => Promise<void>;
  onReject: () => Promise<void>;
  onGenerateDrafts: () => Promise<void>;
  onRetryAnalysis: () => Promise<void>;
}

const stateTone = (state: string): 'amber' | 'red' | 'blue' | 'green' | 'neutral' => {
  switch (state) {
    case 'error':
      return 'red';
    case 'loading':
      return 'blue';
    case 'success':
      return 'green';
    case 'empty':
      return 'amber';
    default:
      return 'neutral';
  }
};

export function AnalysisView({
  analysis,
  canValidate,
  busyAction,
  onValidate,
  onReject,
  onGenerateDrafts,
  onRetryAnalysis,
}: AnalysisViewProps) {
  const [selectedScreenId, setSelectedScreenId] = useState<string | null>(null);
  const [selectedComponent, setSelectedComponent] = useState<AnalysisComponent | null>(null);

  if (analysis.status === 'PENDING' || analysis.status === 'PROCESSING') {
    return (
      <Card className="border-white/10 p-6">
        <div className="flex items-center gap-3" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-blue-400" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-[#F9FAFB]">Analizando diseño de interfaz…</p>
            <p className="text-xs text-[#9CA3AF]">
              Etapa actual: {analysis.progress_stage ?? analysis.status}
            </p>
          </div>
        </div>
      </Card>
    );
  }

  if (analysis.status === 'FAILED' || !analysis.result) {
    return (
      <Card className="border-red-500/30 bg-red-500/5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-red-200">
                El análisis no pudo completarse
              </h3>
              <p className="mt-1 text-xs text-red-300" role="alert">
                {analysis.error_message ?? DESIGN_INTAKE_MESSAGES.technicalFailure}
              </p>
              {analysis.error_code ? (
                <p className="mt-1 text-[11px] text-[#9CA3AF]">Código: {analysis.error_code}</p>
              ) : null}
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            disabled={busyAction}
            onClick={() => void onRetryAnalysis()}
          >
            <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Reintentar análisis
          </Button>
        </div>
      </Card>
    );
  }

  const { screens, flows, questions, assumptions, accessibility_observations } = analysis.result;
  const activeScreen = screens.find((s) => s.screen_id === selectedScreenId) ?? screens[0] ?? null;
  const activeImage =
    analysis.images.find((img) => img.seq === activeScreen?.image_seq) ??
    analysis.images[0] ??
    null;

  const isValidated = analysis.validation_status === 'VALIDATED';
  const isRejected = analysis.validation_status === 'REJECTED';

  return (
    <div className="space-y-4">
      <Card className="border-white/10 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[#F9FAFB]">
                Resultado del análisis visual
              </h2>
              <Badge tone={isValidated ? 'green' : isRejected ? 'red' : 'amber'}>
                {isValidated
                  ? 'Validado'
                  : isRejected
                    ? 'Rechazado'
                    : 'Pendiente de validación humana'}
              </Badge>
              <Badge tone="neutral">{screens.length} pantalla(s)</Badge>
              <Badge tone="blue">{flows.length} flujo(s)</Badge>
            </div>
            <p className="text-xs text-[#9CA3AF]">
              {isValidated
                ? 'Análisis validado. Ya puedes generar borradores de historias trazables.'
                : DESIGN_INTAKE_MESSAGES.analysisReady}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canValidate ? (
              <>
                {!isValidated ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={busyAction}
                    onClick={() => void onValidate()}
                  >
                    <CheckCircle2 className="mr-1.5 h-4 w-4 text-emerald-400" aria-hidden="true" />
                    {DESIGN_INTAKE_MESSAGES.validateAnalysis}
                  </Button>
                ) : null}
                {!isRejected ? (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busyAction}
                    onClick={() => void onReject()}
                  >
                    <XCircle className="mr-1.5 h-4 w-4 text-red-400" aria-hidden="true" />
                    {DESIGN_INTAKE_MESSAGES.rejectAnalysis}
                  </Button>
                ) : null}
              </>
            ) : (
              <span className="text-xs text-[#9CA3AF]">
                {DESIGN_INTAKE_MESSAGES.onlyAdminManagerValidate}
              </span>
            )}

            <Button
              type="button"
              variant="primary"
              disabled={!isValidated || busyAction}
              onClick={() => void onGenerateDrafts()}
            >
              <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {busyAction ? 'Procesando…' : DESIGN_INTAKE_MESSAGES.generateStories}
            </Button>
          </div>
        </div>

        {analysis.injection_flagged ? (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200"
          >
            {isValidated
              ? 'Se detectó texto potencialmente dirigido a la IA dentro de la imagen (DIS-11). Este análisis fue validado explícitamente por un Administrador o Gerente.'
              : 'Se detectó texto potencialmente dirigido a la IA dentro de la imagen (DIS-11). Un Administrador o Gerente debe revisar y validar explícitamente el análisis antes de generar historias.'}
          </div>
        ) : null}
      </Card>

      {/* Screen selector + detail */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="border-white/10 p-4 lg:col-span-4">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-[#F9FAFB]">
            <Layers className="h-4 w-4 text-blue-400" aria-hidden="true" />
            Pantallas detectadas
          </h3>
          <div className="space-y-2">
            {screens.map((scr) => {
              const selected = activeScreen?.screen_id === scr.screen_id;
              return (
                <button
                  key={scr.screen_id}
                  type="button"
                  onClick={() => {
                    setSelectedScreenId(scr.screen_id);
                    setSelectedComponent(null);
                  }}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    selected
                      ? 'border-blue-500/60 bg-blue-500/10'
                      : 'border-white/10 bg-[#161722] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#F9FAFB]">{scr.name}</span>
                    <span className="font-mono text-[11px] text-[#9CA3AF]">{scr.screen_id}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#9CA3AF]">{scr.purpose}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Badge tone="neutral">{scr.components.length} comp.</Badge>
                    {scr.states.map((st) => (
                      <Badge key={st} tone={stateTone(st)}>
                        {st}
                      </Badge>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {activeScreen ? (
          <Card className="border-white/10 p-4 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-semibold text-[#F9FAFB]">{activeScreen.name}</h3>
                <p className="mt-0.5 text-xs text-[#9CA3AF]">{activeScreen.purpose}</p>
              </div>
              <span className="rounded bg-[#1E1F2B] px-2 py-1 font-mono text-xs text-blue-300">
                {activeScreen.screen_id}
              </span>
            </div>

            {activeImage ? (
              <div className="mt-3 overflow-hidden rounded-lg border border-white/10 bg-[#0E0F17] p-2">
                <div className="flex items-center justify-between px-1 pb-2 text-xs text-[#9CA3AF]">
                  <span>
                    Imagen #{activeImage.seq} ({activeImage.width}×{activeImage.height})
                  </span>
                  {selectedComponent ? (
                    <Badge tone="blue">
                      Seleccionado: {selectedComponent.label} ({selectedComponent.component_id})
                    </Badge>
                  ) : null}
                </div>
                <img
                  src={resolveSignedMediaUrl(activeImage.thumb_url ?? activeImage.signed_url)}
                  alt={`Miniatura de ${activeScreen.name}`}
                  className="mx-auto max-h-56 rounded object-contain"
                />
              </div>
            ) : null}

            <div className="mt-4">
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#9CA3AF]">
                Componentes y campos de formulario
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[#9CA3AF]">
                    <tr>
                      <th className="py-2 pr-3">ID</th>
                      <th className="py-2 pr-3">Tipo</th>
                      <th className="py-2 pr-3">Etiqueta visible</th>
                      <th className="py-2">Dato / Obligatorio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-[#D1D5DB]">
                    {activeScreen.components.map((comp) => {
                      const isSel = selectedComponent?.component_id === comp.component_id;
                      return (
                        <tr
                          key={comp.component_id}
                          onClick={() => setSelectedComponent(comp)}
                          className={`cursor-pointer transition-colors ${
                            isSel ? 'bg-blue-500/15' : 'hover:bg-white/5'
                          }`}
                        >
                          <td className="py-2 pr-3 font-mono text-[11px] text-blue-300">
                            {comp.component_id}
                          </td>
                          <td className="py-2 pr-3">
                            <Badge tone="neutral">{comp.kind}</Badge>
                          </td>
                          <td className="py-2 pr-3 font-medium text-[#F9FAFB]">{comp.label}</td>
                          <td className="py-2">
                            {comp.data_type ? `${comp.data_type} ` : ''}
                            {comp.required_field === true ? (
                              <Badge tone="amber">Obligatorio</Badge>
                            ) : comp.required_field === false ? (
                              <Badge tone="neutral">Opcional</Badge>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
        ) : null}
      </div>

      {/* Flows, Questions, Assumptions & Accessibility Observations */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-white/10 p-4">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#F9FAFB]">
            <ArrowRight className="h-4 w-4 text-blue-400" aria-hidden="true" />
            Flujos detectados
          </h3>
          {flows.length === 0 ? (
            <p className="text-xs text-[#6B7280]">No se detectaron transiciones entre pantallas.</p>
          ) : (
            <ul className="space-y-2 text-xs text-[#D1D5DB]">
              {flows.map((f, i) => (
                <li key={`${f.from}-${f.to}-${i}`} className="rounded bg-[#161722] p-2">
                  <span className="font-mono text-blue-300">{f.from}</span> →{' '}
                  <span className="font-mono text-emerald-300">{f.to}</span>
                  <p className="mt-0.5 text-[#9CA3AF]">Disparador: {f.trigger}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="border-white/10 p-4">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#F9FAFB]">
            <HelpCircle className="h-4 w-4 text-amber-400" aria-hidden="true" />
            Preguntas y supuestos
          </h3>
          <div className="space-y-2 text-xs text-[#D1D5DB]">
            {questions.map((q, idx) => (
              <p key={`q-${idx}`} className="rounded bg-[#161722] p-2">
                <strong className="text-amber-300">Pregunta:</strong> {q}
              </p>
            ))}
            {assumptions.map((a, idx) => (
              <p key={`a-${idx}`} className="rounded bg-[#161722] p-2">
                <strong className="text-violet-300">Supuesto:</strong> {a}
              </p>
            ))}
          </div>
        </Card>

        <Card className="border-white/10 p-4">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#F9FAFB]">
            <Eye className="h-4 w-4 text-teal-400" aria-hidden="true" />
            Accesibilidad
          </h3>
          {accessibility_observations.length === 0 ? (
            <p className="text-xs text-[#6B7280]">Sin observaciones registradas.</p>
          ) : (
            <ul className="space-y-2 text-xs text-[#D1D5DB]">
              {accessibility_observations.map((obs, idx) => (
                <li key={`obs-${idx}`} className="rounded bg-[#161722] p-2">
                  <div className="mb-1">
                    <Badge tone="teal">{DESIGN_INTAKE_MESSAGES.accessibilityBadge}</Badge>
                  </div>
                  <p>{obs}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
