import { Film, ImageIcon, Trash2, UploadCloud } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/demo-ui';
import { MARKETING_MESSAGES } from '../messages';
import type { MarketingLanguage, MarketingMode } from '../types';

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_TOTAL_BYTES = 50 * 1024 * 1024;
const MAX_FILES = 3;

interface PreviewFile {
  id: string;
  file: File;
  url: string;
  isVideo: boolean;
}

interface NewMarketingQueryPanelProps {
  initialMode?: MarketingMode;
  busy: boolean;
  onSubmit: (payload: {
    files: File[];
    brief: string;
    mode: MarketingMode;
    language: MarketingLanguage;
    confirmedSensitiveCheck: boolean;
  }) => Promise<void>;
  onCancel?: () => void;
}

export function NewMarketingQueryPanel({
  initialMode = 'IMAGE_ONLY',
  busy,
  onSubmit,
  onCancel,
}: NewMarketingQueryPanelProps) {
  const [mode, setMode] = useState<MarketingMode>(initialMode);
  const [language, setLanguage] = useState<MarketingLanguage>('es');
  const [brief, setBrief] = useState('');
  const [confirmedSensitive, setConfirmedSensitive] = useState(false);
  const [previews, setPreviews] = useState<PreviewFile[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = previewUrlsRef;
    return () => {
      for (const u of urls.current) {
        URL.revokeObjectURL(u);
      }
      urls.current = [];
    };
  }, []);

  const addFiles = (incoming: FileList | File[] | null) => {
    if (!incoming || incoming.length === 0) return;
    setFormError(null);
    const list = Array.from(incoming);
    const next = [...previews];

    for (const file of list) {
      if (next.length >= MAX_FILES) {
        setFormError(MARKETING_MESSAGES.filesCountError);
        break;
      }
      const isImg = ALLOWED_IMAGE_TYPES.has(file.type);
      const isVid = ALLOWED_VIDEO_TYPES.has(file.type);
      if (!isImg && !isVid) {
        setFormError(MARKETING_MESSAGES.fileFormatError);
        continue;
      }
      if (isImg && file.size > MAX_IMAGE_BYTES) {
        setFormError(MARKETING_MESSAGES.imageSizeError);
        continue;
      }
      if (isVid && file.size > MAX_VIDEO_BYTES) {
        setFormError(MARKETING_MESSAGES.videoSizeError);
        continue;
      }
      const currentTotal = next.reduce((acc, item) => acc + item.file.size, 0);
      if (currentTotal + file.size > MAX_TOTAL_BYTES) {
        setFormError(MARKETING_MESSAGES.totalSizeError);
        continue;
      }
      const url = URL.createObjectURL(file);
      previewUrlsRef.current.push(url);
      next.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        file,
        url,
        isVideo: isVid,
      });
    }
    setPreviews(next);
  };

  const removePreview = (id: string) => {
    setPreviews((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) {
        URL.revokeObjectURL(target.url);
        previewUrlsRef.current = previewUrlsRef.current.filter((u) => u !== target.url);
      }
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (previews.length < 1 || previews.length > MAX_FILES) {
      setFormError(MARKETING_MESSAGES.filesCountError);
      return;
    }
    const trimmedBrief = brief.trim();
    if (trimmedBrief.length < 20 || trimmedBrief.length > 2000) {
      setFormError(MARKETING_MESSAGES.briefLengthError);
      return;
    }
    if (!confirmedSensitive) {
      setFormError(MARKETING_MESSAGES.sensitiveCheckRequired);
      return;
    }

    await onSubmit({
      files: previews.map((p) => p.file),
      brief: trimmedBrief,
      mode,
      language,
      confirmedSensitiveCheck: confirmedSensitive,
    });
  };

  const totalMb = (previews.reduce((sum, p) => sum + p.file.size, 0) / (1024 * 1024)).toFixed(2);

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">Nueva consulta de marketing</h3>
          <p className="text-xs text-[#9CA3AF]">
            Adjunta entre 1 y 3 imágenes (PNG/JPG/WEBP ≤5 MB) o videos (MP4/WEBM ≤25 MB, ≤60 s).
            Total máx. 50 MB.
          </p>
        </div>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
            Cancelar
          </Button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-[#D1D5DB]">
              Modo de análisis
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('IMAGE_ONLY')}
                className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                  mode === 'IMAGE_ONLY'
                    ? 'border-blue-500/60 bg-blue-500/15 text-white'
                    : 'border-white/10 bg-[#1E1F2B] text-[#9CA3AF] hover:text-white'
                }`}
              >
                <div className="font-semibold">Solo imagen / video</div>
                <div className="text-[11px] opacity-80">Sin contexto del backlog</div>
              </button>
              <button
                type="button"
                onClick={() => setMode('PROJECT_CONTEXT')}
                className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                  mode === 'PROJECT_CONTEXT'
                    ? 'border-blue-500/60 bg-blue-500/15 text-white'
                    : 'border-white/10 bg-[#1E1F2B] text-[#9CA3AF] hover:text-white'
                }`}
              >
                <div className="font-semibold">Con contexto del proyecto</div>
                <div className="text-[11px] opacity-80">Funcionalidades terminadas</div>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="mkt-language"
              className="mb-1.5 block text-xs font-medium text-[#D1D5DB]"
            >
              Idioma de la sugerencia
            </label>
            <select
              id="mkt-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as MarketingLanguage)}
              className="w-full rounded-lg border border-white/10 bg-[#1E1F2B] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="es">Español (es)</option>
              <option value="en">English (en)</option>
            </select>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-[#D1D5DB]">
            Material creativo propio ({previews.length}/3 — {totalMb} MB)
          </span>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
            className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#161724] px-4 py-6 text-center"
          >
            <UploadCloud className="mb-2 h-7 w-7 text-blue-400" />
            <p className="text-sm text-[#E5E7EB]">
              Arrastra imágenes o videos aquí, o selecciona desde tu equipo
            </p>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              PNG, JPG, WEBP (máx. 5 MB) · MP4, WEBM (máx. 25 MB, máx. 60 s)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              aria-label="Seleccionar archivos multimedia"
              multiple
              accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <Button
              type="button"
              variant="secondary"
              className="mt-3"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy || previews.length >= MAX_FILES}
            >
              Seleccionar archivos
            </Button>
          </div>

          {previews.length > 0 && (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {previews.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-lg border border-white/10 bg-[#1E1F2B]"
                >
                  <div className="relative flex h-28 items-center justify-center bg-[#0B0C10]">
                    {item.isVideo ? (
                      <video
                        src={item.url}
                        className="h-full w-full object-contain"
                        muted
                        playsInline
                      />
                    ) : (
                      <img
                        src={item.url}
                        alt={item.file.name}
                        className="h-full w-full object-contain"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => removePreview(item.id)}
                      aria-label={`Quitar ${item.file.name}`}
                      className="absolute top-1.5 right-1.5 rounded-md bg-black/70 p-1 text-red-300 hover:bg-red-500/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2 text-xs">
                    <span className="flex items-center gap-1 truncate text-[#E5E7EB]">
                      {item.isVideo ? (
                        <Film className="h-3.5 w-3.5 shrink-0 text-violet-400" />
                      ) : (
                        <ImageIcon className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                      )}
                      <span className="truncate">{item.file.name}</span>
                    </span>
                    <Badge tone={item.isVideo ? 'violet' : 'blue'}>
                      {(item.file.size / 1024 / 1024).toFixed(1)} MB
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="mkt-brief" className="font-medium text-[#D1D5DB]">
              Brief de campaña
            </label>
            <span className="text-[#9CA3AF]">{brief.trim().length}/2000</span>
          </div>
          <textarea
            id="mkt-brief"
            rows={4}
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            maxLength={2000}
            placeholder={MARKETING_MESSAGES.briefPlaceholder}
            className="w-full rounded-lg border border-white/10 bg-[#1E1F2B] px-3 py-2 text-sm text-white placeholder:text-[#6B7280] focus:border-blue-500 focus:outline-none"
          />
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 text-xs text-[#E5E7EB]">
          <input
            type="checkbox"
            checked={confirmedSensitive}
            onChange={(e) => setConfirmedSensitive(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#1E1F2B]"
          />
          <span>{MARKETING_MESSAGES.sensitiveCheckLabel}</span>
        </label>

        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
          >
            {formError}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button type="submit" disabled={busy}>
            {busy ? 'Creando consulta…' : 'Crear consulta'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
