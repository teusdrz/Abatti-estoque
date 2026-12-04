import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatNumber } from '@/lib/format';
import { Button } from './Button';

export function Pagination({
  page, totalPages, total, pageSize, onPageChange,
}: { page: number; totalPages: number; total: number; pageSize: number; onPageChange: (p: number) => void }) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <nav className="flex items-center justify-between gap-3 py-4" aria-label="Paginação">
      <p className="text-[13px] text-muted tabular">
        {formatNumber(from)}–{formatNumber(to)} de {formatNumber(total)}
      </p>
      <div className="flex items-center gap-1.5">
        <Button variant="secondary" size="icon-sm" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Página anterior">
          <ChevronLeft className="size-4" />
        </Button>
        <span className="min-w-20 text-center text-[13px] tabular">
          Página {page} de {totalPages}
        </span>
        <Button variant="secondary" size="icon-sm" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} aria-label="Próxima página">
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}
