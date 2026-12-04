import { useState, type FormEvent } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '@/api/client';
import { productsApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { Field, Input } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { ProductThumb } from '@/components/ui/ProductThumb';
import { cn } from '@/lib/cn';
import { formatDate, formatMoney, formatPercent, percentChange } from '@/lib/format';
import { useProductMutation } from './hooks';

interface PriceTarget {
  id: number;
  name: string;
  sku: string;
  priceCents: number;
  priceUpdatedAt: string | null;
  image?: { thumb: string } | null;
}

const QUICK = [-10, -5, 5, 10];

export function PriceDialog({ product, open, onOpenChange }: { product: PriceTarget; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [value, setValue] = useState<number | null>(product.priceCents);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const mutation = useProductMutation((args: { cents: number; reason: string | null }) =>
    productsApi.updatePrice(product.id, args.cents, args.reason),
  );

  const change = value !== null ? percentChange(product.priceCents, value) : null;
  const unchanged = value === product.priceCents;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (value === null || unchanged) return;
    setError(null);
    try {
      await mutation.mutateAsync({ cents: value, reason: reason.trim() || null });
      toast.success('Valor atualizado', { description: `${product.name}: ${formatMoney(value)}` });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível salvar o valor.');
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Alterar valor"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="submit" form="price-form" loading={mutation.isPending} disabled={value === null || unchanged}>
            Salvar novo valor
          </Button>
        </>
      }
    >
      <form id="price-form" onSubmit={submit} className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <ProductThumb src={product.image?.thumb} alt="" className="size-12 rounded-sm" />
          <div className="min-w-0">
            <p className="truncate font-medium">{product.name}</p>
            <p className="text-[12.5px] text-muted">
              {product.sku} · atual {formatMoney(product.priceCents)} desde {formatDate(product.priceUpdatedAt)}
            </p>
          </div>
        </div>

        <Field label="Novo valor" htmlFor="new-price">
          <CurrencyInput id="new-price" value={value} onValueChange={setValue} autoFocus className="h-12 text-[18px] font-semibold" />
        </Field>

        <div className="flex flex-wrap items-center gap-2">
          {QUICK.map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => setValue(Math.round(product.priceCents * (1 + pct / 100)))}
              className="h-8 rounded-full border border-line px-3 text-[13px] tabular hover:border-ink"
            >
              {pct > 0 ? '+' : ''}{pct}%
            </button>
          ))}
          {change !== null && !unchanged && (
            <span className={cn('ml-auto inline-flex items-center gap-1 text-[13px] font-medium tabular', change > 0 ? 'text-ok' : 'text-danger')}>
              {change > 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
              {formatPercent(change)}
            </span>
          )}
        </div>

        <Field label="Motivo" htmlFor="price-reason" optional hint="Fica registrado no histórico de valores.">
          <Input id="price-reason" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder="Ex.: reajuste do fornecedor" />
        </Field>

        {error && <p className="text-[13px] text-danger">{error}</p>}
      </form>
    </Modal>
  );
}
