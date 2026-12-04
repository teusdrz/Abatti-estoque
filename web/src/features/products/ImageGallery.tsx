import { useEffect, useState } from 'react';
import { Dialog } from 'radix-ui';
import { ChevronLeft, ChevronRight, ImageOff, Maximize2, X } from 'lucide-react';
import type { ProductImage } from '@/api/types';
import { cn } from '@/lib/cn';

export function ImageGallery({ images, alt }: { images: ProductImage[]; alt: string }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  useEffect(() => setIndex(0), [images.length]);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 bg-canvas text-subtle">
        <ImageOff className="size-8" />
        <span className="text-[13px]">Produto sem foto</span>
      </div>
    );
  }

  const current = images[Math.min(index, images.length - 1)]!;
  const go = (d: number) => setIndex((i) => (i + d + images.length) % images.length);

  return (
    <div>
      <button onClick={() => setZoom(true)} className="group relative block aspect-[4/3] w-full overflow-hidden bg-canvas" aria-label="Ampliar foto">
        <img src={current.md} alt={alt} className="size-full object-contain" decoding="async" />
        <span className="absolute right-3 bottom-3 flex size-9 items-center justify-center rounded-full bg-paper/90 text-ink opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
          <Maximize2 className="size-4" />
        </span>
      </button>
      {images.length > 1 && (
        <div className="scrollbar-thin flex gap-2 overflow-x-auto px-5 pt-3 sm:px-6">
          {images.map((img, i) => (
            <button
              key={img.id}
              onClick={() => setIndex(i)}
              className={cn('size-16 shrink-0 overflow-hidden rounded-sm border-2', i === index ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100')}
              aria-label={`Foto ${i + 1}`}
            >
              <img src={img.thumb} alt="" className="size-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      <Dialog.Root open={zoom} onOpenChange={setZoom}>
        <Dialog.Portal>
          <Dialog.Overlay className="animate-fade-in fixed inset-0 z-50 bg-ink/95" />
          <Dialog.Content
            className="fixed inset-0 z-50 flex items-center justify-center outline-none"
            aria-describedby={undefined}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') go(1);
              if (e.key === 'ArrowLeft') go(-1);
            }}
          >
            <Dialog.Title className="sr-only">{alt}</Dialog.Title>
            <img src={current.lg} alt={alt} className="max-h-[92dvh] max-w-[94vw] object-contain" />
            <Dialog.Close className="absolute top-4 right-4 flex size-11 items-center justify-center rounded-full bg-paper/10 text-paper hover:bg-paper/20" aria-label="Fechar">
              <X className="size-5" />
            </Dialog.Close>
            {images.length > 1 && (
              <>
                <button onClick={() => go(-1)} className="absolute left-4 flex size-11 items-center justify-center rounded-full bg-paper/10 text-paper hover:bg-paper/20" aria-label="Foto anterior">
                  <ChevronLeft className="size-5" />
                </button>
                <button onClick={() => go(1)} className="absolute right-4 flex size-11 items-center justify-center rounded-full bg-paper/10 text-paper hover:bg-paper/20" aria-label="Próxima foto">
                  <ChevronRight className="size-5" />
                </button>
                <span className="absolute bottom-5 text-[13px] text-paper/70 tabular">{index + 1} de {images.length}</span>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
