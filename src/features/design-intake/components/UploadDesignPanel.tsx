import { ArrowDown, ArrowUp, GripVertical, ImagePlus, Trash2, Upload } from 'lucide-react';
import { useEffect, useId, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/demo-ui';
import { DESIGN_INTAKE_MESSAGES } from '../messages';

const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_IMAGES = 8;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_TOTAL_BYTES = 30 * 1024 * 1024;

interface QueuedImage {
  id: string;
  file: File;
  previewUrl: string;
}

interface UploadDesignPanelProps {
  busy: boolean;
  onSubmit: (payload: {
    files: File[];
    title: string;
    confirmed: boolean;
    analyzeImmediately: boolean;
  }) => Promise<void>;
  onCancel: () => void;
}

export function UploadDesignPanel({ busy, onSubmit, onCancel }: UploadDesignPanelProps) {
  const inputId = useId();
  const titleId = useId();
  const checkId = useId();
  const [title, setTitle] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [queued, setQueued] = useState<QueuedImage[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const createdUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
      urls.clear();
    };
  }, []);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const incoming = Array.from(fileList);

    if (queued.length + incoming.length > MAX_IMAGES) {
      setError(DESIGN_INTAKE_MESSAGES.tooManyImages);
      return;
    }

    const nextItems: QueuedImage[] = [];
    let runningTotal = queued.reduce((acc, q) => acc + q.file.size, 0);

    for (const file of incoming) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        for (const item of nextItems) {
          URL.revokeObjectURL(item.previewUrl);
          createdUrlsRef.current.delete(item.previewUrl);
        }
        setError(DESIGN_INTAKE_MESSAGES.unsupportedFormat);
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        for (const item of nextItems) {
          URL.revokeObjectURL(item.previewUrl);
          createdUrlsRef.current.delete(item.previewUrl);
        }
        setError(DESIGN_INTAKE_MESSAGES.fileTooLarge);
        return;
      }
      runningTotal += file.size;
      if (runningTotal > MAX_TOTAL_BYTES) {
        for (const item of nextItems) {
          URL.revokeObjectURL(item.previewUrl);
          createdUrlsRef.current.delete(item.previewUrl);
        }
        setError(DESIGN_INTAKE_MESSAGES.fileTooLarge);
        return;
      }
      const previewUrl = URL.createObjectURL(file);
      createdUrlsRef.current.add(previewUrl);
      nextItems.push({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        previewUrl,
      });
    }

    setQueued((prev) => [...prev, ...nextItems]);
  };

  const moveItem = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= queued.length || fromIdx === toIdx) return;
    setQueued((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      if (moved) copy.splice(toIdx, 0, moved);
      return copy;
    });
  };

  const removeItem = (idx: number) => {
    setQueued((prev) => {
      const target = prev[idx];
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        createdUrlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleReorderKeyDown = (idx: number, e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      moveItem(idx, idx - 1);
    } else if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowRight')) {
      e.preventDefault();
      moveItem(idx, idx + 1);
    }
  };

  const handleDrop = (targetIdx: number, e: DragEvent<HTMLLIElement>) => {
    e.preventDefault();
    if (dragIndex !== null && dragIndex !== targetIdx) {
      moveItem(dragIndex, targetIdx);
    }
    setDragIndex(null);
  };

  const handleSubmit = async (analyzeImmediately: boolean) => {
    setError(null);
    if (queued.length === 0) {
      setError(DESIGN_INTAKE_MESSAGES.minImagesRequired);
      return;
    }
    if (title.trim().length > 100) {
      setError(DESIGN_INTAKE_MESSAGES.titleTooLong);
      return;
    }
    if (!confirmed) {
      setError(DESIGN_INTAKE_MESSAGES.sensitiveCheckRequired);
      return;
    }
    await onSubmit({
      files: queued.map((q) => q.file),
      title: title.trim(),
      confirmed,
      analyzeImmediately,
    });
  };

  return (
    <Card className="border-white/10 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#F9FAFB]">
            {DESIGN_INTAKE_MESSAGES.uploadButton}
          </h2>
          <p className="mt-0.5 text-xs text-[#9CA3AF]">
            Sube de 1 a 8 imágenes PNG, JPG o WEBP (máx. 5 MB c/u, 30 MB total). Reordena con
            arrastre o Alt + flechas para definir el orden del flujo.
          </p>
        </div>
        <Badge tone="blue">{queued.length} / 8</Badge>
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor={titleId} className="block text-xs font-medium text-[#D1D5DB]">
            Título de la carga (opcional, máx. 100 caracteres)
          </label>
          <input
            id={titleId}
            type="text"
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Flujo de inicio de sesión y recuperación"
            className="mt-1.5 w-full rounded-md border border-white/10 bg-[#1E1F2B] px-3 py-2 text-sm text-[#F9FAFB] placeholder:text-[#6B7280] focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="rounded-lg border border-dashed border-white/15 bg-[#161722] p-4">
          <label
            htmlFor={inputId}
            className="flex cursor-pointer flex-col items-center justify-center gap-2 text-center"
          >
            <ImagePlus className="h-6 w-6 text-blue-400" aria-hidden="true" />
            <span className="text-sm font-medium text-[#F9FAFB]">
              Seleccionar imágenes de interfaz
            </span>
            <span className="text-xs text-[#9CA3AF]">
              PNG, JPG o WEBP • EXIF eliminado al subir
            </span>
          </label>
          <input
            id={inputId}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            disabled={busy || queued.length >= MAX_IMAGES}
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </div>

        {queued.length > 0 ? (
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Orden de pantallas">
            {queued.map((item, idx) => (
              <li
                key={item.id}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragEnd={() => setDragIndex(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(idx, e)}
                className="flex flex-col overflow-hidden rounded-lg border border-white/10 bg-[#1E1F2B]"
              >
                <div className="relative h-28 bg-[#0E0F17]">
                  <img
                    src={item.previewUrl}
                    alt={`Vista previa ${idx + 1}`}
                    className="h-full w-full object-contain"
                  />
                  <span className="absolute left-2 top-2 rounded bg-[#12131C]/90 px-2 py-0.5 text-xs font-semibold text-[#F9FAFB] ring-1 ring-white/15">
                    #{idx + 1}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-1 p-2">
                  <button
                    type="button"
                    onKeyDown={(e) => handleReorderKeyDown(idx, e)}
                    aria-label={`Reordenar imagen ${idx + 1}: ${item.file.name}. Usa Alt más flechas.`}
                    className="flex min-w-0 items-center gap-1.5 rounded px-1 py-0.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
                  >
                    <GripVertical
                      className="h-3.5 w-3.5 shrink-0 text-[#6B7280]"
                      aria-hidden="true"
                    />
                    <span className="truncate text-xs text-[#D1D5DB]">{item.file.name}</span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0 || busy}
                      onClick={() => moveItem(idx, idx - 1)}
                      aria-label={`Mover imagen ${idx + 1} hacia arriba`}
                      className="rounded p-1 text-[#9CA3AF] hover:bg-white/10 hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === queued.length - 1 || busy}
                      onClick={() => moveItem(idx, idx + 1)}
                      aria-label={`Mover imagen ${idx + 1} hacia abajo`}
                      className="rounded p-1 text-[#9CA3AF] hover:bg-white/10 hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => removeItem(idx)}
                      aria-label={`Quitar imagen ${idx + 1}`}
                      className="rounded p-1 text-red-400 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        ) : null}

        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-3">
          <label
            htmlFor={checkId}
            className="flex cursor-pointer items-start gap-2.5 text-xs text-amber-100"
          >
            <input
              id={checkId}
              type="checkbox"
              checked={confirmed}
              onChange={(e) => {
                setConfirmed(e.target.checked);
                if (e.target.checked && error === DESIGN_INTAKE_MESSAGES.sensitiveCheckRequired) {
                  setError(null);
                }
              }}
              className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#1E1F2B] text-blue-600 focus:ring-blue-500"
            />
            <span>{DESIGN_INTAKE_MESSAGES.sensitiveCheckLabel}</span>
          </label>
        </div>

        {error ? (
          <p role="alert" className="text-xs font-medium text-red-400">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
            {DESIGN_INTAKE_MESSAGES.cancel}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => void handleSubmit(false)}
          >
            <Upload className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Solo subir
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={busy}
            onClick={() => void handleSubmit(true)}
          >
            {busy ? 'Subiendo…' : DESIGN_INTAKE_MESSAGES.uploadAndAnalyze}
          </Button>
        </div>
      </div>
    </Card>
  );
}
