import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Miniatura do produto com carregamento preguicoso (lazy) e espaco reservado. */
export function ProductThumb({ src, alt, className, iconSize = 'size-5' }: { src: string | null | undefined; alt: string; className?: string; iconSize?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={cn('relative shrink-0 overflow-hidden bg-sunken', className)}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-subtle">
          <ImageOff className={iconSize} aria-hidden />
        </div>
      )}
    </div>
  );
}
