import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, PencilLine, Plus, Tags, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '@/api/client';
import { categoriesApi } from '@/api/endpoints';
import { qk } from '@/api/query-keys';
import type { Category } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCategories } from '@/features/products/hooks';
import { formatNumber } from '@/lib/format';
import { canEdit } from '@/lib/permissions';

export function CategoriesPage() {
  const { user } = useAuth();
  const editable = canEdit(user);
  const queryClient = useQueryClient();
  const { data, isPending, isError, error, refetch } = useCategories();
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: qk.categories });
    queryClient.invalidateQueries({ queryKey: qk.products });
  };
  const onError = (err: unknown) => toast.error(err instanceof ApiError ? (err.fields?.name ?? err.message) : 'Não foi possível salvar.');

  const create = useMutation({ mutationFn: categoriesApi.create, onSuccess: () => { refresh(); setName(''); toast.success('Categoria criada'); }, onError });
  const rename = useMutation({ mutationFn: (c: { id: number; name: string }) => categoriesApi.update(c.id, c.name), onSuccess: () => { refresh(); setEditing(null); toast.success('Categoria renomeada'); }, onError });
  const remove = useMutation({ mutationFn: categoriesApi.remove, onSuccess: () => { refresh(); setToDelete(null); toast.success('Categoria excluída'); }, onError });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length >= 2) create.mutate(name.trim());
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title="Categorias" meta="Organize os produtos para filtrar e reajustar valores por grupo." />

      {editable && (
        <form onSubmit={submit} className="mb-4 flex gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome da nova categoria" maxLength={60} aria-label="Nome da nova categoria" />
          <Button type="submit" icon={<Plus className="size-4" />} loading={create.isPending} disabled={name.trim().length < 2}>
            Adicionar
          </Button>
        </form>
      )}

      <div className="overflow-hidden rounded-md border border-line bg-paper">
        {isError ? (
          <div className="p-4"><ErrorState message={(error as Error).message} onRetry={() => refetch()} /></div>
        ) : isPending ? (
          <div className="divide-y divide-line">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full rounded-none" />)}</div>
        ) : data.length === 0 ? (
          <EmptyState icon={<Tags className="size-5" />} title="Nenhuma categoria" description="Crie categorias como Bolsas, Calçados ou Acessórios." />
        ) : (
          <ul className="divide-y divide-line">
            {data.map((c) => (
              <li key={c.id} className="flex min-h-14 items-center gap-3 px-4 py-2">
                {editing?.id === c.id ? (
                  <form
                    className="flex flex-1 items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      rename.mutate(editing);
                    }}
                  >
                    <Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} autoFocus maxLength={60} aria-label="Novo nome" className="h-9" />
                    <Button type="submit" size="icon-sm" loading={rename.isPending} aria-label="Salvar nome"><Check className="size-4" /></Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => setEditing(null)} aria-label="Cancelar"><X className="size-4" /></Button>
                  </form>
                ) : (
                  <>
                    <Link to={`/produtos?cat=${c.id}`} className="min-w-0 flex-1 truncate font-medium hover:underline">{c.name}</Link>
                    <span className="text-[13px] text-muted tabular">
                      {formatNumber(c.productCount)} {c.productCount === 1 ? 'produto' : 'produtos'}
                    </span>
                    {editable && (
                      <div className="flex">
                        <Button variant="quiet" size="icon-sm" onClick={() => setEditing({ id: c.id, name: c.name })} aria-label={`Renomear ${c.name}`}>
                          <PencilLine className="size-4" />
                        </Button>
                        <Button variant="quiet" size="icon-sm" onClick={() => setToDelete(c)} aria-label={`Excluir ${c.name}`}>
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Excluir categoria"
        description={
          toDelete && toDelete.productCount > 0
            ? `${toDelete.productCount} ${toDelete.productCount === 1 ? 'produto ficará' : 'produtos ficarão'} sem categoria. Os produtos não são apagados.`
            : 'A categoria será removida.'
        }
        confirmLabel="Excluir categoria"
        danger
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id)}
      />
    </div>
  );
}
