import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { ApiError } from '@/api/client';
import { productsApi } from '@/api/endpoints';
import type { ProductDetail } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { useProductMutation } from './hooks';

type MoveType = 'in' | 'out' | 'adjust';
const TYPES: { value: MoveType; label: string; hint: string }[] = [
  { value: 'in', label: 'Entrada', hint: 'Recebimento, devolução de cliente' },
  { value: 'out', label: 'Saída', hint: 'Venda, perda, envio para loja' },
  { value: 'adjust', label: 'Ajuste', hint: 'Corrigir saldo após contagem' },
];

export function StockDialog({ product, open, onOpenChange }: { product: ProductDetail; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [type, setType] = useState<MoveType>('in');
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const mutation = useProductMutation((a: { type: MoveType; qty: number; note: string | null }) =>
    productsApi.moveStock(product.id, a.type, a.qty, a.note),
  );

  const n = qty === '' ? null : Math.max(0, Math.floor(Number(qty)));
  const after = n === null ? null : type === 'in' ? product.stockQty + n : type === 'out' ? product.stockQty - n : n;
  const invalid = n === null || (type !== 'adjust' && n === 0) || (after !== null && after < 0);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (invalid || n === null) return;
    setError(null);
    try {
      await mutation.mutateAsync({ type, qty: n, note: note.trim() || null });
      toast.success('Movimentação registrada', { description: `Saldo atual: ${formatNumber(after!)} ${product.unit}` });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível registrar.');
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Movimentar estoque"
      description={`${product.name} · saldo atual ${formatNumber(product.stockQty)} ${product.unit}`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="submit" form="stock-form" loading={mutation.isPending} disabled={invalid}>
            Registrar movimentação
          </Button>
        </>
      }
    >
      <form id="stock-form" onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid grid-cols-3 gap-1 rounded-sm bg-sunken p-1" role="radiogroup" aria-label="Tipo de movimentação">
          {TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={type === t.value}
              onClick={() => setType(t.value)}
              className={cn('h-9 rounded-[4px] text-[13.5px] font-medium', type === t.value ? 'bg-paper shadow-sm' : 'text-muted hover:text-ink')}
            >
              {t.label}
            </button>
          ))}
        </div>
        <p className="-mt-3 text-[12.5px] text-muted">{TYPES.find((t) => t.value === type)!.hint}</p>

        <Field label={type === 'adjust' ? 'Saldo correto' : 'Quantidade'} htmlFor="stock-qty">
          <Input
            id="stock-qty"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            autoFocus
            className="h-12 text-[18px] font-semibold tabular"
          />
        </Field>

        {after !== null && (
          <div className="flex items-center justify-between rounded-sm border border-line px-4 py-3">
            <span className="text-muted">Saldo após a movimentação</span>
            <span className={cn('text-[16px] font-semibold tabular', after < 0 && 'text-danger')}>
              {formatNumber(after)} {product.unit}
            </span>
          </div>
        )}

        <Field label="Observação" htmlFor="stock-note" optional>
          <Input id="stock-note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: nota fiscal 1234" />
        </Field>

        {error && <p className="text-[13px] text-danger">{error}</p>}
      </form>
    </Modal>
  );
}
