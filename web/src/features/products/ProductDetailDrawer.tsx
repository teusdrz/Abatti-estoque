import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { DropdownMenu } from 'radix-ui';
import {
  Archive, ArchiveRestore, ArrowDownRight, ArrowLeftRight, ArrowUpRight, Ellipsis, PencilLine, Trash2, X,
} from 'lucide-react';
import { toast } from 'sonner';
import { productsApi } from '@/api/endpoints';
import type { ProductDetail } from '@/api/types';
import { Badge, StockIndicator } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Drawer, DrawerClose } from '@/components/ui/Drawer';
import { ErrorState, Skeleton } from '@/components/ui/Feedback';
import { useAuth } from '@/features/auth/AuthProvider';
import { cn } from '@/lib/cn';
import {
  formatDate, formatDateTime, formatMoney, formatNumber, formatPercent, formatRelative, percentChange,
} from '@/lib/format';
import { canEdit, isAdmin } from '@/lib/permissions';
import { useMovements, usePriceHistory, useProduct, useProductMutation } from './hooks';
import { ImageGallery } from './ImageGallery';
import { PriceDialog } from './PriceDialog';
import { StockDialog } from './StockDialog';

export function ProductDetailDrawer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const productId = Number(id);
  const { data: product, isPending, isError, error, refetch } = useProduct(Number.isFinite(productId) ? productId : null);

  const close = () => navigate({ pathname: '/produtos', search: location.search });

  return (
    <Drawer open onOpenChange={(o) => !o && close()} title={product?.name ?? 'Produto'}>
      {isError ? (
        <div className="p-6">
          <DrawerHeader />
          <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
        </div>
      ) : isPending ? (
        <DetailSkeleton />
      ) : (
        <ProductDetailContent product={product} onClose={close} />
      )}
    </Drawer>
  );
}

function DrawerHeader({ children }: { children?: ReactNode }) {
  return (
    <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line px-3 sm:px-4">
      <DrawerClose asChild>
        <Button variant="ghost" size="icon" aria-label="Fechar">
          <X className="size-5" />
        </Button>
      </DrawerClose>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

function ProductDetailContent({ product: p, onClose }: { product: ProductDetail; onClose: () => void }) {
  const { user } = useAuth();
  const editable = canEdit(user);
  const [priceOpen, setPriceOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [confirm, setConfirm] = useState<'archive' | 'delete' | null>(null);
  const [tab, setTab] = useState<'prices' | 'stock'>('prices');

  const archive = useProductMutation(() => productsApi.archive(p.id));
  const restore = useProductMutation(() => productsApi.restore(p.id));
  const remove = useProductMutation(() => productsApi.remove(p.id));

  const margin = p.costCents && p.priceCents ? ((p.priceCents - p.costCents) / p.priceCents) * 100 : null;
  const archived = p.status === 'archived';

  return (
    <>
      <DrawerHeader>
        {editable && (
          <>
            <Link to={`/produtos/${p.id}/editar`}>
              <Button variant="secondary" size="sm" icon={<PencilLine className="size-4" />}>Editar</Button>
            </Link>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Mais ações"><Ellipsis className="size-5" /></Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content align="end" sideOffset={6} className="animate-pop-in z-50 min-w-52 rounded-md border border-line bg-paper p-1.5 shadow-pop">
                  {archived ? (
                    <DropdownMenu.Item
                      className="flex h-10 cursor-pointer items-center gap-2.5 rounded-sm px-3 outline-none data-[highlighted]:bg-sunken"
                      onSelect={async () => {
                        await restore.mutateAsync(undefined);
                        toast.success('Produto restaurado');
                      }}
                    >
                      <ArchiveRestore className="size-4 text-muted" /> Restaurar produto
                    </DropdownMenu.Item>
                  ) : (
                    <DropdownMenu.Item
                      className="flex h-10 cursor-pointer items-center gap-2.5 rounded-sm px-3 outline-none data-[highlighted]:bg-sunken"
                      onSelect={() => setConfirm('archive')}
                    >
                      <Archive className="size-4 text-muted" /> Arquivar produto
                    </DropdownMenu.Item>
                  )}
                  {isAdmin(user) && (
                    <DropdownMenu.Item
                      className="flex h-10 cursor-pointer items-center gap-2.5 rounded-sm px-3 text-danger outline-none data-[highlighted]:bg-danger-bg"
                      onSelect={() => setConfirm('delete')}
                    >
                      <Trash2 className="size-4" /> Excluir definitivamente
                    </DropdownMenu.Item>
                  )}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </>
        )}
      </DrawerHeader>

      <div className="scrollbar-thin flex-1 overflow-y-auto pb-10">
        <ImageGallery images={p.images} alt={p.name} />

        <div className="px-5 pt-6 sm:px-6">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
            <span className="tabular">{p.sku}</span>
            {p.categoryName && <><span aria-hidden>·</span><span>{p.categoryName}</span></>}
            {archived && <Badge tone="ink">Arquivado</Badge>}
          </div>
          <h2 className="mt-1.5 font-display text-[30px] leading-[1.1] font-medium sm:text-[34px]">{p.name}</h2>

          {/* Valor e estoque: as duas informacoes mais consultadas */}
          <div className="mt-6 grid grid-cols-1 overflow-hidden rounded-md border border-line sm:grid-cols-2">
            <div className="flex flex-col p-5">
              <span className="text-[13px] text-muted">Valor de venda</span>
              <span className="mt-1 text-[30px] leading-tight font-semibold tracking-tight tabular">{formatMoney(p.priceCents)}</span>
              <span className="mt-1 text-[12.5px] text-muted">
                Atualizado em {formatDate(p.priceUpdatedAt)} ({formatRelative(p.priceUpdatedAt)})
              </span>
              {editable && !archived && (
                <Button className="mt-4 self-start" size="sm" onClick={() => setPriceOpen(true)} icon={<PencilLine className="size-4" />}>
                  Alterar valor
                </Button>
              )}
            </div>
            <div className="flex flex-col border-t border-line p-5 sm:border-t-0 sm:border-l">
              <span className="text-[13px] text-muted">Estoque</span>
              <span className="mt-1 text-[30px] leading-tight font-semibold tracking-tight tabular">
                {formatNumber(p.stockQty)} <span className="text-[16px] font-normal text-muted">{p.unit}</span>
              </span>
              <span className="mt-1 flex items-center gap-2 text-[12.5px] text-muted">
                <StockIndicator status={p.stockStatus} qty={p.stockQty} unit={p.unit} />
                mínimo {formatNumber(p.minStock)}
              </span>
              {editable && !archived && (
                <Button className="mt-4 self-start" size="sm" variant="secondary" onClick={() => setStockOpen(true)} icon={<ArrowLeftRight className="size-4" />}>
                  Movimentar
                </Button>
              )}
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-b border-line pb-6 text-[13.5px]">
            <Info label="Código (SKU)" value={p.sku} />
            <Info label="Código de barras" value={p.barcode} />
            <Info label="Localização" value={p.location} />
            <Info label="Unidade" value={p.unit} />
            <Info label="Custo" value={p.costCents !== null ? formatMoney(p.costCents) : null} />
            <Info label="Margem" value={margin !== null ? `${margin.toFixed(1).replace('.', ',')}%` : null} />
            <Info label="Cadastrado em" value={formatDate(p.createdAt)} />
            <Info label="Cadastrado por" value={p.createdByName} />
          </dl>

          {p.description && (
            <section className="border-b border-line py-6">
              <h3 className="mb-2 font-medium">Descrição</h3>
              <p className="leading-relaxed whitespace-pre-line text-ink-soft">{p.description}</p>
            </section>
          )}

          <section className="pt-6">
            <div className="flex gap-6 border-b border-line" role="tablist">
              {([['prices', 'Histórico de valores'], ['stock', 'Movimentações']] as const).map(([key, label]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={cn('-mb-px border-b-2 pb-3 text-[14px]', tab === key ? 'border-ink font-medium' : 'border-transparent text-muted hover:text-ink')}
                >
                  {label}
                </button>
              ))}
            </div>
            {tab === 'prices' ? <PriceHistoryList productId={p.id} /> : <MovementsList productId={p.id} unit={p.unit} />}
          </section>
        </div>
      </div>

      {priceOpen && <PriceDialog product={p} open={priceOpen} onOpenChange={setPriceOpen} />}
      {stockOpen && <StockDialog product={p} open={stockOpen} onOpenChange={setStockOpen} />}

      <ConfirmDialog
        open={confirm === 'archive'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Arquivar produto"
        description="O produto sai das listagens, mas o histórico é mantido. Você pode restaurá-lo pelo filtro Arquivados."
        confirmLabel="Arquivar"
        loading={archive.isPending}
        onConfirm={async () => {
          await archive.mutateAsync(undefined);
          toast.success('Produto arquivado');
          onClose();
        }}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Excluir definitivamente"
        description={<>Esta ação remove <strong className="text-ink">{p.name}</strong>, suas fotos e todo o histórico. Não pode ser desfeita.</>}
        confirmLabel="Excluir produto"
        danger
        loading={remove.isPending}
        onConfirm={async () => {
          await remove.mutateAsync(undefined);
          toast.success('Produto excluído');
          onClose();
        }}
      />
    </>
  );
}

function Info({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12.5px] text-muted">{label}</dt>
      <dd className={cn('mt-0.5 truncate', !value && 'text-subtle')}>{value || 'Não informado'}</dd>
    </div>
  );
}

function PriceHistoryList({ productId }: { productId: number }) {
  const { data, isPending } = usePriceHistory(productId);
  if (isPending) return <ListSkeleton />;
  if (!data?.length) return <p className="py-6 text-muted">Nenhuma alteração registrada.</p>;
  return (
    <ol className="divide-y divide-line">
      {data.map((h) => {
        const change = percentChange(h.oldPriceCents, h.newPriceCents);
        return (
          <li key={h.id} className="flex items-start justify-between gap-4 py-3.5">
            <div className="min-w-0">
              <p className="tabular">
                {h.oldPriceCents !== null && <span className="text-muted line-through decoration-subtle">{formatMoney(h.oldPriceCents)}</span>}
                {h.oldPriceCents !== null && <span className="mx-1.5 text-subtle">para</span>}
                <span className="font-semibold">{formatMoney(h.newPriceCents)}</span>
              </p>
              <p className="mt-0.5 truncate text-[12.5px] text-muted">
                {h.reason ?? 'Sem motivo informado'}{h.userName ? ` · ${h.userName}` : ''}
              </p>
            </div>
            <div className="shrink-0 text-right">
              {change !== null && (
                <span className={cn('inline-flex items-center gap-0.5 text-[12.5px] font-medium tabular', change >= 0 ? 'text-ok' : 'text-danger')}>
                  {change >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                  {formatPercent(change)}
                </span>
              )}
              <p className="text-[12.5px] text-muted tabular">{formatDateTime(h.changedAt)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const MOVE_LABEL = { in: 'Entrada', out: 'Saída', adjust: 'Ajuste' };

function MovementsList({ productId, unit }: { productId: number; unit: string }) {
  const { data, isPending } = useMovements(productId);
  if (isPending) return <ListSkeleton />;
  if (!data?.length) return <p className="py-6 text-muted">Nenhuma movimentação registrada.</p>;
  return (
    <ol className="divide-y divide-line">
      {data.map((m) => {
        const signed = m.type === 'out' ? -m.quantity : m.quantity;
        return (
          <li key={m.id} className="flex items-start justify-between gap-4 py-3.5">
            <div className="min-w-0">
              <p>
                <span className="font-medium">{MOVE_LABEL[m.type]}</span>
                <span className={cn('ml-2 font-semibold tabular', signed >= 0 ? 'text-ok' : 'text-danger')}>
                  {signed > 0 ? '+' : ''}{formatNumber(signed)} {unit}
                </span>
              </p>
              <p className="mt-0.5 truncate text-[12.5px] text-muted">
                {m.note ?? 'Sem observação'}{m.userName ? ` · ${m.userName}` : ''}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[12.5px] tabular">Saldo {formatNumber(m.balanceAfter)}</p>
              <p className="text-[12.5px] text-muted tabular">{formatDateTime(m.createdAt)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-4 py-4">
      {[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <>
      <DrawerHeader />
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="space-y-3 p-6">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="mt-6 h-32 w-full" />
      </div>
    </>
  );
}
