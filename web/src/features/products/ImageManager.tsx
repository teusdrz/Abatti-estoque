import { useRef, useState, type DragEvent } from 'react';
import { ImagePlus, LoaderCircle, Star, Trash2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface ManagedImage {
  key: string | number;
  src: string;
}

const MAX_MB = 10;
const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif';

/**
 * Area de fotos: arrastar e soltar no computador, camera ou galeria no celular.
 * A primeira foto e a capa exibida nas listagens.
 */
export function ImageManager({
  images, onAdd, onRemove, onMakeCover, max, uploading, disabled,
}: {
  images: ManagedImage[];
  onAdd: (files: File[]) => void;
  onRemove: (key: ManagedImage['key']) => void;
  onMakeCover: (key: ManagedImage['key']) => void;
  max: number;
  uploading?: boolean;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const remaining = max - images.length;

  function accept(list: FileList | null) {
    if (!list) return;
    setError(null);
    const files = Array.from(list).filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
    const tooBig = files.filter((f) => f.size > MAX_MB * 1024 * 1024);
    if (tooBig.length) setError(`${tooBig.length} foto(s) acima de ${MAX_MB} MB foram ignoradas.`);
    const valid = files.filter((f) => f.size <= MAX_MB * 1024 * 1024).slice(0, remaining);
    if (files.length > remaining) setError(`Limite de ${max} fotos por produto.`);
    if (valid.length) onAdd(valid);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (!disabled) accept(e.dataTransfer.files);
  }

  return (
    <div>
      {images.length > 0 && (
        <ul className="mb-3 grid grid-cols-3 gap-2">
          {images.map((img, i) => (
            <li key={img.key} className="group relative aspect-square overflow-hidden rounded-sm bg-sunken">
              <img src={img.src} alt={`Foto ${i + 1}`} className="size-full object-cover" />
              {i === 0 && (
                <span className="absolute top-1.5 left-1.5 rounded-full bg-ink px-2 py-0.5 text-[11px] font-medium text-paper">Capa</span>
              )}
              <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-ink/60 to-transparent p-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                {i !== 0 && (
                  <button
                    type="button"
                    onClick={() => onMakeCover(img.key)}
                    className="flex size-8 items-center justify-center rounded-full bg-paper text-ink hover:bg-canvas"
                    aria-label="Usar como capa"
                    title="Usar como capa"
                  >
                    <Star className="size-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onRemove(img.key)}
                  className="flex size-8 items-center justify-center rounded-full bg-paper text-danger hover:bg-danger-bg"
                  aria-label="Remover foto"
                  title="Remover foto"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {remaining > 0 && (
        <button
          type="button"
          disabled={disabled || uploading}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'flex w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed px-4 py-8 text-center transition-colors',
            dragging ? 'border-ink bg-sunken' : 'border-line-strong hover:border-ink hover:bg-canvas',
            (disabled || uploading) && 'cursor-not-allowed opacity-60',
          )}
        >
          {uploading ? <LoaderCircle className="size-6 animate-spin text-muted" /> : <ImagePlus className="size-6 text-muted" strokeWidth={1.5} />}
          <span className="font-medium">{uploading ? 'Enviando fotos…' : 'Adicionar fotos'}</span>
          <span className="text-[12.5px] text-muted">
            Arraste aqui ou toque para escolher. JPG, PNG, WEBP ou HEIC até {MAX_MB} MB. Restam {remaining}.
          </span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          accept(e.target.files);
          e.target.value = '';
        }}
      />
      {error && <p className="mt-2 text-[12.5px] text-danger">{error}</p>}
    </div>
  );
}
