import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowDownRight, ArrowUpRight, Percent, Search, Undo2, X } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '@/api/client';
import { productsApi } from '@/api/endpoints';
import { qk } from '@/api/query-keys';
import type { ProductFilters, ProductListItem } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Field, Input, Select } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { ProductThumb } from '@/components/ui/ProductThumb';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCategories, useProducts } from '@/features/products/hooks';
import { cn } from '@/lib/cn';
import { formatDate, formatMoney, formatNumber, formatPercent, formatRelative, percentChange } from '@/lib/format';
import { canEdit } from '@/lib/permissions';

interface Pending {
  item: ProductListItem;
  newCents: number;
}

type Rounding = 'none' | '90' | '00';

function applyAdjust(cents: number, pct: number, rounding: Rounding) {
  let v = Math.round(cents * (1 + pct / 100));
  if (rounding === '90') v = Math.max(90, Math.floor(v / 100) * 100 + 90);
  if (rounding === '00') v = Math.round(v / 100) * 100;
  return Math.max(0, v);
}

/**
 * Tabela de valores: edita varios precos como em uma planilha.
 * As alteracoes ficam pendentes (destacadas) ate "Salvar alteracoes", e sao gravadas
 * de uma vez com historico. Enter leva para o proximo produto.
 */
export function PriceTablePage() {
  const { user } = useAuth();
  const editable = canEdit(user);
  const queryClient = useQueryClient();
  const { data: categories } = useCategories();

  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [filters, setFilters] = useState<ProductFilters>({ sort: 'name', order: 'asc', page: 1, pageSize: 100, stock: 'all', status: 'active' });
  const query = useMemo(() => ({ ...filters, search: debounced || undefined }), [filters, debounced]);
  const { data, isPending, isError, error, refetch, isFetching } = useProducts(query);

  const [pending, setPending] = useState<Map<number, Pending>>(new Map());
  const [selected, setSelected] = useState<Map<number, ProductListItem>>(new Map());
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setFilters((f) => ({ ...f, page: 1 }));
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  // Protege alteracoes nao salvas (fechar aba ou trocar de tela).
  const dirty = pending.size > 0;
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);

  const setPrice = useCallback((item: ProductListItem, cents: number | null) => {
    setPending((prev) => {
      const next = new Map(prev);
      if (cents === null || cents === item.priceCents) next.delete(item.id);
      else next.set(item.id, { item, newCents: cents });
      return next;
    });
  }, []);

  const items = data?.items ?? [];
  const allOnPageSelected = items.length > 0 && items.every((i) => selected.has(i.id));

  function toggleAll() {
    setSelected((prev) => {
      const next = new Map(prev);
      if (allOnPageSelected) items.forEach((i) => next.delete(i.id));
      else items.forEach((i) => next.set(i.id, i));
      return next;
    });
  }

  function toggle(item: ProductListItem) {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.set(item.id, item);
      return next;
    });
  }

  function focusNext(index: number) {
    const inputs = tableRef.current?.querySelectorAll<HTMLInputElement>('input[data-price-input]:not([data-mobile])');
    const mobile = window.matchMedia('(max-width: 767px)').matches;
    const list = mobile ? tableRef.current?.querySelectorAll<HTMLInputElement>('input[data-mobile]') : inputs;
    const el = list?.[index + 1];
    if (el) {
      el.focus();
      el.scrollIntoView({ block: 'nearest' });
    }
  }

  async function save() {
    setSaving(true);
    try {
      const payload = [...pending.values()].map((p) => ({ id: p.item.id, priceCents: p.newCents }));
      const res = await productsApi.bulkPrices(payload, reason.trim() || null);
      setPending(new Map());
      setReason('');
      await queryClient.invalidateQueries({ queryKey: qk.products });
      queryClient.invalidateQueries({ queryKey: qk.dashboard });
      toast.success(res.updated === 1 ? '1 valor atualizado' : `${formatNumber(res.updated)} valores atualizados`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  }

  const totals = useMemo(() => {
    let before = 0;
    let after = 0;
    pending.forEach((p) => {
      before += p.item.priceCents;
      after += p.newCents;
    });
    return { avg: before ? ((after - before) / before) * 100 : 0 };
  }, [pending]);

  return (
    <>
      <PageHeader
        title="Tabela de valores"
        meta="Altere vários valores de uma vez. Nada é gravado até você salvar."
        actions={
          editable && selected.size > 0 ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => setSelected(new Map())} icon={<X className="size-4" />}>
                Limpar seleção
              </Button>
              <Button onClick={() => setAdjustOpen(true)} icon={<Percent className="size-4" />}>
                Reajustar {formatNumber(selected.size)} {selected.size === 1 ? 'produto' : 'produtos'}
              </Button>
            </>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <div className="relative min-w-0 flex-1 sm:min-w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome ou código"
            aria-label="Buscar produtos"
            className="h-10 w-full rounded-sm border border-line bg-paper pr-3 pl-9 outline-none hover:border-line-strong focus:border-ink focus:ring-1 focus:ring-ink"
          />
        </div>
        <div className="flex gap-2">
          <Select
            aria-label="Categoria"
            value={filters.categoryId ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, categoryId: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}
            className="min-w-0 flex-1 sm:w-52"
          >
            <option value="">Todas as categorias</option>
            {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select
            aria-label="Ordenar"
            value={`${filters.sort}:${filters.order}`}
            onChange={(e) => {
              const [sort, order] = e.target.value.split(':') as [ProductFilters['sort'], ProductFilters['order']];
              setFilters((f) => ({ ...f, sort, order, page: 1 }));
            }}
            className="min-w-0 flex-1 sm:w-64"
          >
            <option value="name:asc">Nome (A–Z)</option>
            <option value="priceUpdated:asc">Sem atualização há mais tempo</option>
            <option value="priceUpdated:desc">Atualizados recentemente</option>
            <option value="price:desc">Maior valor</option>
            <option value="price:asc">Menor valor</option>
            <option value="sku:asc">Código (SKU)</option>
          </Select>
        </div>
      </div>

      <div ref={tableRef} className={cn('mt-4 overflow-hidden rounded-md border border-line bg-paper transition-opacity', isFetching && 'opacity-60')}>
        {isError ? (
          <div className="p-4"><ErrorState message={(error as Error).message} onRetry={() => refetch()} /></div>
        ) : isPending ? (
          <div className="space-y-px">{Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-none" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={<Search className="size-5" />} title="Nenhum produto encontrado" description="Revise a busca ou a categoria." />
        ) : (
          <>
            {/* Computador */}
            <table className="hidden w-full text-left md:table">
              <thead className="sticky top-0 z-10 bg-canvas text-[12.5px] text-muted">
                <tr className="border-b border-line">
                  {editable && (
                    <th className="w-11 py-2.5 pl-4">
                      <Checkbox checked={allOnPageSelected} onChange={toggleAll} label="Selecionar todos da página" />
                    </th>
                  )}
                  <th className="py-2.5 pl-4 font-normal">Produto</th>
                  <th className="hidden py-2.5 font-normal xl:table-cell">Categoria</th>
                  <th className="py-2.5 pr-4 text-right font-normal">Valor atual</th>
                  <th className="w-44 py-2.5 pr-4 font-normal">Novo valor</th>
                  <th className="w-24 py-2.5 text-right font-normal">Variação</th>
                  <th className="w-40 py-2.5 pr-4 pl-6 font-normal">Atualizado em</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => {
                  const p = pending.get(item.id);
                  const change = p ? percentChange(item.priceCents, p.newCents) : null;
                  return (
                    <tr key={item.id} className={cn('border-b border-line last:border-0', p ? 'bg-changed' : 'hover:bg-[#fafaf9]')}>
                      {editable && (
                        <td className="relative py-2 pl-4">
                          {p && <span className="absolute inset-y-0 left-0 w-[3px] bg-changed-line" aria-hidden />}
                          <Checkbox checked={selected.has(item.id)} onChange={() => toggle(item)} label={`Selecionar ${item.name}`} />
                        </td>
                      )}
                      <td className="py-2 pl-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <ProductThumb src={item.image?.thumb} alt="" className="size-10 rounded-sm" iconSize="size-4" />
                          <div className="min-w-0">
                            <p className="max-w-[28ch] truncate font-medium xl:max-w-[40ch]">{item.name}</p>
                            <p className="text-[12.5px] text-muted">{item.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden py-2 text-muted xl:table-cell">{item.categoryName ?? '—'}</td>
                      <td className={cn('py-2 pr-4 text-right tabular', p && 'text-muted line-through decoration-subtle')}>{formatMoney(item.priceCents)}</td>
                      <td className="py-2 pr-4">
                        {editable ? (
                          <CurrencyInput
                            data-price-input
                            value={p?.newCents ?? item.priceCents}
                            onValueChange={(v) => setPrice(item, v)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                focusNext(index);
                              }
                              if (e.key === 'Escape') setPrice(item, null);
                            }}
                            aria-label={`Novo valor de ${item.name}`}
                            className={cn('h-9 font-semibold', p && 'border-changed-line')}
                          />
                        ) : (
                          <span className="tabular font-semibold">{formatMoney(item.priceCents)}</span>
                        )}
                      </td>
                      <td className="py-2 text-right">
                        {change !== null ? <Change value={change} /> : <span className="text-subtle">—</span>}
                      </td>
                      <td className="py-2 pr-4 pl-6 leading-tight">
                        <div className="tabular">{formatDate(item.priceUpdatedAt)}</div>
                        <div className="text-[12px] text-muted">{formatRelative(item.priceUpdatedAt)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Celular */}
            <ul className="divide-y divide-line md:hidden">
              {items.map((item, index) => {
                const p = pending.get(item.id);
                const change = p ? percentChange(item.priceCents, p.newCents) : null;
                return (
                  <li key={item.id} className={cn('relative p-3.5', p && 'bg-changed')}>
                    {p && <span className="absolute inset-y-0 left-0 w-[3px] bg-changed-line" aria-hidden />}
                    <div className="flex items-center gap-3">
                      {editable && <Checkbox checked={selected.has(item.id)} onChange={() => toggle(item)} label={`Selecionar ${item.name}`} />}
                      <ProductThumb src={item.image?.thumb} alt="" className="size-12 rounded-sm" iconSize="size-4" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{item.name}</p>
                        <p className="text-[12.5px] text-muted">
                          {item.sku} · {formatMoney(item.priceCents)} em {formatDate(item.priceUpdatedAt)}
                        </p>
                      </div>
                    </div>
                    {editable && (
                      <div className="mt-2.5 flex items-center gap-3">
                        <div className="flex-1">
                          <CurrencyInput
                            data-price-input
                            data-mobile
                            enterKeyHint="next"
                            value={p?.newCents ?? item.priceCents}
                            onValueChange={(v) => setPrice(item, v)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                focusNext(index);
                              }
                            }}
                            aria-label={`Novo valor de ${item.name}`}
                            className={cn('font-semibold', p && 'border-changed-line')}
                          />
                        </div>
                        <div className="w-20 text-right">{change !== null ? <Change value={change} /> : null}</div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          total={data.total}
          pageSize={data.pageSize}
          onPageChange={(page) => {
            setFilters((f) => ({ ...f, page }));
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* Barra de alteracoes pendentes */}
      {dirty && (
        <div className="sticky bottom-16 z-20 -mx-4 mt-2 border-t-2 border-changed-line bg-paper px-4 py-3 shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.2)] sm:-mx-6 sm:px-6 lg:bottom-0 lg:-mx-10 lg:px-10">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex items-baseline gap-3">
              <span className="font-semibold">
                {formatNumber(pending.size)} {pending.size === 1 ? 'valor alterado' : 'valores alterados'}
              </span>
              <span className="text-[13px] text-muted tabular">variação média {formatPercent(totals.avg)}</span>
            </div>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Motivo (opcional), ex.: tabela de dezembro"
              maxLength={200}
              aria-label="Motivo da alteração"
              className="lg:ml-auto lg:w-80"
            />
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setPending(new Map())} icon={<Undo2 className="size-4" />} className="flex-1 lg:flex-none">
                Descartar
              </Button>
              <Button onClick={save} loading={saving} className="flex-1 lg:flex-none">
                Salvar alterações
              </Button>
            </div>
          </div>
        </div>
      )}

      <AdjustModal
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
        items={[...selected.values()]}
        pending={pending}
        onApply={(pct, rounding) => {
          setPending((prev) => {
            const next = new Map(prev);
            selected.forEach((item) => {
              const v = applyAdjust(item.priceCents, pct, rounding);
              if (v === item.priceCents) next.delete(item.id);
              else next.set(item.id, { item, newCents: v });
            });
            return next;
          });
          setAdjustOpen(false);
          toast.message('Reajuste aplicado na tabela', { description: 'Revise os valores destacados e salve para confirmar.' });
        }}
      />

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(o) => !o && blocker.reset?.()}
        title="Sair sem salvar?"
        description={`Você tem ${pending.size} ${pending.size === 1 ? 'valor alterado' : 'valores alterados'} que ainda não foram salvos.`}
        confirmLabel="Sair e descartar"
        danger
        onConfirm={() => blocker.proceed?.()}
      />
    </>
  );
}

function Change({ value }: { value: number }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-[13px] font-medium tabular', value >= 0 ? 'text-ok' : 'text-danger')}>
      {value >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
      {formatPercent(value)}
    </span>
  );
}

function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={label}
      className="size-[18px] cursor-pointer rounded-[4px] accent-ink"
    />
  );
}

function AdjustModal({
  open, onOpenChange, items, onApply,
}: {
  open: boolean; onOpenChange: (o: boolean) => void; items: ProductListItem[]; pending: Map<number, Pending>;
  onApply: (pct: number, rounding: Rounding) => void;
}) {
  const [direction, setDirection] = useState<'up' | 'down'>('up');
  const [pctText, setPctText] = useState('10');
  const [rounding, setRounding] = useState<Rounding>('none');
  const pct = (parseFloat(pctText.replace(',', '.')) || 0) * (direction === 'up' ? 1 : -1);
  const preview = items.slice(0, 3);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Reajustar valores"
      description={`${formatNumber(items.length)} ${items.length === 1 ? 'produto selecionado' : 'produtos selecionados'}`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={() => onApply(pct, rounding)} disabled={pct === 0 && rounding === 'none'}>Aplicar na tabela</Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-1 rounded-sm bg-sunken p-1" role="radiogroup" aria-label="Tipo de reajuste">
          {(['up', 'down'] as const).map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={direction === d}
              onClick={() => setDirection(d)}
              className={cn('h-9 rounded-[4px] text-[13.5px] font-medium', direction === d ? 'bg-paper shadow-sm' : 'text-muted hover:text-ink')}
            >
              {d === 'up' ? 'Aumentar' : 'Reduzir'}
            </button>
          ))}
        </div>
        <Field label="Percentual" htmlFor="adjust-pct">
          <div className="relative">
            <Input id="adjust-pct" inputMode="decimal" value={pctText} onChange={(e) => setPctText(e.target.value.replace(/[^\d,.]/g, ''))} className="h-12 pr-10 text-[18px] font-semibold tabular" />
            <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-muted">%</span>
          </div>
        </Field>
        <Field label="Arredondamento" htmlFor="adjust-round">
          <Select id="adjust-round" value={rounding} onChange={(e) => setRounding(e.target.value as Rounding)}>
            <option value="none">Sem arredondamento</option>
            <option value="90">Terminar em ,90 (ex.: R$ 149,90)</option>
            <option value="00">Valor inteiro (ex.: R$ 150,00)</option>
          </Select>
        </Field>
        {preview.length > 0 && (
          <div className="rounded-sm border border-line">
            <p className="border-b border-line px-3 py-2 text-[12.5px] text-muted">Prévia</p>
            <ul className="divide-y divide-line">
              {preview.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 px-3 py-2 text-[13px]">
                  <span className="truncate">{i.name}</span>
                  <span className="shrink-0 tabular">
                    <span className="text-muted">{formatMoney(i.priceCents)}</span>
                    <span className="mx-1.5 text-subtle">para</span>
                    <span className="font-semibold">{formatMoney(applyAdjust(i.priceCents, pct, rounding))}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
}
