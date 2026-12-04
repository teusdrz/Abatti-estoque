import { useEffect, useRef, useState } from 'react';
import { LayoutGrid, List, Search, X } from 'lucide-react';
import type { ProductFilters } from '@/api/types';
import { Select } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { useCategories } from './hooks';
import type { ViewMode } from './useProductFilters';

const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: 'name:asc', label: 'Nome (A–Z)' },
  { value: 'name:desc', label: 'Nome (Z–A)' },
  { value: 'priceUpdated:desc', label: 'Valor atualizado recentemente' },
  { value: 'priceUpdated:asc', label: 'Valor sem atualização há mais tempo' },
  { value: 'price:desc', label: 'Maior valor' },
  { value: 'price:asc', label: 'Menor valor' },
  { value: 'stock:asc', label: 'Menor estoque' },
  { value: 'stock:desc', label: 'Maior estoque' },
  { value: 'sku:asc', label: 'Código (SKU)' },
  { value: 'created:desc', label: 'Cadastrados recentemente' },
];

export function ProductToolbar({
  filters, view, onChange, onViewChange,
}: {
  filters: ProductFilters;
  view: ViewMode;
  onChange: (patch: Record<string, string | number | undefined>) => void;
  onViewChange: (v: ViewMode) => void;
}) {
  const { data: categories } = useCategories();
  const [search, setSearch] = useState(filters.search ?? '');
  const inputRef = useRef<HTMLInputElement>(null);

  // Busca com atraso curto (debounce): nao consulta o servidor a cada tecla.
  useEffect(() => {
    if ((filters.search ?? '') === search) return;
    const t = setTimeout(() => onChange({ q: search.trim() || undefined }), 250);
    return () => clearTimeout(t);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setSearch(filters.search ?? ''), [filters.search]);

  // Atalho "/" foca a busca.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, código (SKU) ou código de barras"
          aria-label="Buscar produtos"
          className="h-12 w-full rounded-md border border-line bg-paper pr-20 pl-11 text-[15px] outline-none placeholder:text-subtle hover:border-line-strong focus:border-ink focus:ring-1 focus:ring-ink [&::-webkit-search-cancel-button]:hidden"
        />
        <div className="absolute inset-y-0 right-2 flex items-center gap-1">
          {search ? (
            <button onClick={() => setSearch('')} className="rounded-sm p-1.5 text-muted hover:bg-sunken hover:text-ink" aria-label="Limpar busca">
              <X className="size-4" />
            </button>
          ) : (
            <kbd className="hidden h-6 items-center rounded-[4px] border border-line px-2 font-sans text-[12px] text-muted sm:flex">/</kbd>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Select
          aria-label="Categoria"
          value={filters.categoryId ?? ''}
          onChange={(e) => onChange({ cat: e.target.value || undefined })}
          className="min-w-0 flex-1 sm:w-48 sm:flex-none"
        >
          <option value="">Todas as categorias</option>
          {categories?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.productCount})
            </option>
          ))}
        </Select>
        <Select
          aria-label="Situação do estoque"
          value={filters.stock}
          onChange={(e) => onChange({ stock: e.target.value })}
          className="min-w-0 flex-1 sm:w-44 sm:flex-none"
        >
          <option value="all">Todo o estoque</option>
          <option value="ok">Em estoque</option>
          <option value="low">Estoque baixo</option>
          <option value="out">Esgotados</option>
        </Select>
        <Select
          aria-label="Ordenar por"
          value={`${filters.sort}:${filters.order}`}
          onChange={(e) => {
            const [sort, order] = e.target.value.split(':');
            onChange({ sort: sort === 'name' && order === 'asc' ? undefined : sort, order: sort === 'name' && order === 'asc' ? undefined : order });
          }}
          className="min-w-0 flex-[1.4] sm:w-auto sm:min-w-56 sm:flex-none"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Situação do cadastro"
          value={filters.status}
          onChange={(e) => onChange({ status: e.target.value === 'active' ? undefined : e.target.value })}
          className="min-w-0 flex-1 sm:w-36 sm:flex-none"
        >
          <option value="active">Ativos</option>
          <option value="archived">Arquivados</option>
        </Select>

        <div className="ml-auto hidden items-center rounded-sm border border-line bg-paper p-0.5 sm:flex" role="group" aria-label="Modo de exibição">
          {(['list', 'grid'] as const).map((mode) => {
            const Icon = mode === 'list' ? List : LayoutGrid;
            return (
              <button
                key={mode}
                onClick={() => onViewChange(mode)}
                aria-pressed={view === mode}
                className={cn(
                  'flex h-8 items-center gap-1.5 rounded-[4px] px-2.5 text-[13px]',
                  view === mode ? 'bg-ink text-paper' : 'text-muted hover:text-ink',
                )}
              >
                <Icon className="size-4" />
                {mode === 'list' ? 'Lista' : 'Grade'}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
