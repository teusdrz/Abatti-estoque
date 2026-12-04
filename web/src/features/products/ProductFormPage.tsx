import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { ChevronLeft, Plus } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiError } from '@/api/client';
import { categoriesApi, productsApi } from '@/api/endpoints';
import { qk } from '@/api/query-keys';
import type { ProductDetail, ProductInput } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/features/auth/AuthProvider';
import { formatMoney } from '@/lib/format';
import { canEdit } from '@/lib/permissions';
import { useCategories, useProduct, useProductMutation } from './hooks';
import { ImageManager, type ManagedImage } from './ImageManager';

const UNITS = [
  { value: 'un', label: 'Unidade (un)' },
  { value: 'par', label: 'Par' },
  { value: 'pç', label: 'Peça (pç)' },
  { value: 'cx', label: 'Caixa (cx)' },
  { value: 'kit', label: 'Kit' },
  { value: 'm', label: 'Metro (m)' },
  { value: 'kg', label: 'Quilo (kg)' },
];
const MAX_IMAGES = 8;

interface FormState {
  sku: string; name: string; description: string; categoryId: string; unit: string; barcode: string;
  location: string; priceCents: number | null; costCents: number | null; minStock: string; initialStock: string; priceReason: string;
}

const empty: FormState = {
  sku: '', name: '', description: '', categoryId: '', unit: 'un', barcode: '', location: '',
  priceCents: null, costCents: null, minStock: '0', initialStock: '0', priceReason: '',
};

const fromProduct = (p: ProductDetail): FormState => ({
  sku: p.sku, name: p.name, description: p.description, categoryId: p.categoryId ? String(p.categoryId) : '',
  unit: p.unit, barcode: p.barcode ?? '', location: p.location ?? '', priceCents: p.priceCents, costCents: p.costCents,
  minStock: String(p.minStock), initialStock: '0', priceReason: '',
});

export function ProductFormPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isEdit = !!id;
  const { data: product, isPending, isError, error } = useProduct(isEdit ? Number(id) : null);

  if (!canEdit(user)) return <Navigate to="/produtos" replace />;
  if (isEdit && isError) return <ErrorState message={(error as Error).message} />;
  if (isEdit && isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  return <ProductForm key={product?.id ?? 'new'} product={isEdit ? product : undefined} />;
}

function ProductForm({ product }: { product?: ProductDetail }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = !!product;
  const { data: categories } = useCategories();
  const [form, setForm] = useState<FormState>(product ? fromProduct(product) : empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [newCategoryOpen, setNewCategoryOpen] = useState(false);

  // Fotos: no cadastro ficam locais ate salvar; na edicao sao enviadas na hora.
  const [localFiles, setLocalFiles] = useState<{ key: string; file: File; url: string }[]>([]);
  useEffect(() => () => localFiles.forEach((f) => URL.revokeObjectURL(f.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const upload = useProductMutation((files: File[]) => productsApi.uploadImages(product!.id, files));
  const removeImage = useProductMutation((imageId: number) => productsApi.removeImage(product!.id, imageId));
  const makeCover = useProductMutation((imageId: number) => productsApi.setCover(product!.id, imageId));
  const { data: live } = useProduct(product?.id ?? null);
  const current = live ?? product;

  const images: ManagedImage[] = isEdit
    ? (current?.images ?? []).map((i) => ({ key: i.id, src: i.thumb }))
    : localFiles.map((f) => ({ key: f.key, src: f.url }));

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors(({ [key]: _, ...rest }) => rest);
  };

  const priceChanged = isEdit && form.priceCents !== product.priceCents;
  const margin = useMemo(() => {
    if (!form.priceCents || form.costCents === null) return null;
    return ((form.priceCents - form.costCents) / form.priceCents) * 100;
  }, [form.priceCents, form.costCents]);

  function validate() {
    const e: Record<string, string> = {};
    if (!form.name.trim() || form.name.trim().length < 2) e.name = 'Informe o nome do produto.';
    if (!form.sku.trim()) e.sku = 'Informe o código (SKU).';
    else if (!/^[A-Za-z0-9._\-/]+$/.test(form.sku.trim())) e.sku = 'Use apenas letras, números, ponto, hífen, barra ou sublinhado.';
    if (form.priceCents === null) e.priceCents = 'Informe o valor de venda.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) {
      document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const payload: ProductInput = {
      sku: form.sku.trim(),
      name: form.name.trim(),
      description: form.description.trim(),
      categoryId: form.categoryId ? Number(form.categoryId) : null,
      unit: form.unit,
      barcode: form.barcode.trim() || null,
      location: form.location.trim() || null,
      priceCents: form.priceCents!,
      costCents: form.costCents,
      minStock: Math.max(0, parseInt(form.minStock || '0', 10) || 0),
      ...(isEdit
        ? { priceReason: form.priceReason.trim() || null }
        : { initialStock: Math.max(0, parseInt(form.initialStock || '0', 10) || 0) }),
    };

    setSaving(true);
    try {
      let saved = isEdit ? await productsApi.update(product.id, payload) : await productsApi.create(payload);
      if (!isEdit && localFiles.length) {
        try {
          saved = await productsApi.uploadImages(saved.id, localFiles.map((f) => f.file));
        } catch (err) {
          toast.error('Produto salvo, mas as fotos não foram enviadas', { description: err instanceof ApiError ? err.message : undefined });
        }
      }
      queryClient.setQueryData(qk.product(saved.id), saved);
      queryClient.invalidateQueries({ queryKey: qk.products });
      queryClient.invalidateQueries({ queryKey: qk.dashboard });
      queryClient.invalidateQueries({ queryKey: qk.categories });
      toast.success(isEdit ? 'Alterações salvas' : 'Produto cadastrado', { description: saved.name });
      navigate(`/produtos/${saved.id}`, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setErrors(err.fields);
        if (err.status === 409) setErrors((x) => ({ ...x, sku: err.message }));
        toast.error(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAddImages(files: File[]) {
    if (!isEdit) {
      setLocalFiles((list) => [...list, ...files.map((file) => ({ key: crypto.randomUUID(), file, url: URL.createObjectURL(file) }))]);
      return;
    }
    try {
      await upload.mutateAsync(files);
      toast.success(files.length > 1 ? `${files.length} fotos adicionadas` : 'Foto adicionada');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Falha ao enviar fotos.');
    }
  }

  function handleRemoveImage(key: ManagedImage['key']) {
    if (!isEdit) {
      setLocalFiles((list) => {
        const target = list.find((f) => f.key === key);
        if (target) URL.revokeObjectURL(target.url);
        return list.filter((f) => f.key !== key);
      });
      return;
    }
    removeImage.mutate(Number(key), { onSuccess: () => toast.success('Foto removida') });
  }

  function handleMakeCover(key: ManagedImage['key']) {
    if (!isEdit) {
      setLocalFiles((list) => {
        const target = list.find((f) => f.key === key)!;
        return [target, ...list.filter((f) => f.key !== key)];
      });
      return;
    }
    makeCover.mutate(Number(key));
  }

  const backHref = isEdit ? `/produtos/${product.id}` : '/produtos';

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Link to={backHref} className="mb-3 inline-flex items-center gap-1 text-[13px] text-muted hover:text-ink">
        <ChevronLeft className="size-4" /> {isEdit ? 'Voltar ao produto' : 'Produtos'}
      </Link>
      <header className="flex flex-col gap-1 pb-6">
        <h1 className="font-display text-[34px] leading-[1.05] font-medium sm:text-[40px]">
          {isEdit ? 'Editar produto' : 'Cadastrar produto'}
        </h1>
        {isEdit && <p className="text-muted">{product.name}</p>}
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="flex flex-col gap-5">
          <Panel title="Identificação">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Nome do produto" htmlFor="name" error={errors.name} className="sm:col-span-2">
                <Input id="name" value={form.name} onChange={(e) => set('name', e.target.value)} invalid={!!errors.name} maxLength={160} autoFocus={!isEdit} placeholder="Ex.: Bolsa tote Milano couro caramelo" />
              </Field>
              <Field label="Código (SKU)" htmlFor="sku" error={errors.sku} hint="Código interno único do produto.">
                <Input id="sku" value={form.sku} onChange={(e) => set('sku', e.target.value.toUpperCase())} invalid={!!errors.sku} maxLength={60} placeholder="AB-00001" className="uppercase" />
              </Field>
              <Field label="Código de barras" htmlFor="barcode" optional error={errors.barcode}>
                <Input id="barcode" value={form.barcode} onChange={(e) => set('barcode', e.target.value)} inputMode="numeric" maxLength={60} />
              </Field>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="category" className="text-[13px] font-medium">Categoria</label>
                  <button type="button" onClick={() => setNewCategoryOpen(true)} className="inline-flex items-center gap-1 text-[12.5px] text-muted hover:text-ink">
                    <Plus className="size-3.5" /> Nova categoria
                  </button>
                </div>
                <Select id="category" value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
                  <option value="">Sem categoria</option>
                  {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </div>
              <Field label="Unidade de medida" htmlFor="unit">
                <Select id="unit" value={form.unit} onChange={(e) => set('unit', e.target.value)}>
                  {UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                  {!UNITS.some((u) => u.value === form.unit) && <option value={form.unit}>{form.unit}</option>}
                </Select>
              </Field>
            </div>
          </Panel>

          <Panel title="Valores">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Valor de venda" htmlFor="price" error={errors.priceCents}>
                <CurrencyInput id="price" value={form.priceCents} allowEmpty onValueChange={(v) => set('priceCents', v)} invalid={!!errors.priceCents} className="font-semibold" />
              </Field>
              <Field label="Custo" htmlFor="cost" optional hint="Visível apenas internamente.">
                <CurrencyInput id="cost" value={form.costCents} allowEmpty onValueChange={(v) => set('costCents', v)} />
              </Field>
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium">Margem</span>
                <div className="flex h-10 items-center rounded-sm bg-canvas px-3 tabular text-muted">
                  {margin === null ? 'Informe valor e custo' : `${margin.toFixed(1).replace('.', ',')}%`}
                </div>
              </div>
              {priceChanged && (
                <Field
                  label="Motivo da alteração de valor"
                  htmlFor="priceReason"
                  optional
                  className="sm:col-span-3"
                  hint={`De ${formatMoney(product.priceCents)} para ${formatMoney(form.priceCents)}. Fica registrado no histórico.`}
                >
                  <Input id="priceReason" value={form.priceReason} maxLength={200} onChange={(e) => set('priceReason', e.target.value)} placeholder="Ex.: nova tabela do fornecedor" />
                </Field>
              )}
            </div>
          </Panel>

          <Panel title="Estoque">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {!isEdit && (
                <Field label="Estoque inicial" htmlFor="initialStock" hint="Quantidade disponível hoje.">
                  <Input id="initialStock" type="number" inputMode="numeric" min={0} value={form.initialStock} onChange={(e) => set('initialStock', e.target.value)} className="tabular" />
                </Field>
              )}
              <Field label="Estoque mínimo" htmlFor="minStock" hint="Abaixo disso, o produto aparece como estoque baixo.">
                <Input id="minStock" type="number" inputMode="numeric" min={0} value={form.minStock} onChange={(e) => set('minStock', e.target.value)} className="tabular" />
              </Field>
              <Field label="Localização" htmlFor="location" optional hint="Prateleira, corredor ou depósito.">
                <Input id="location" value={form.location} maxLength={80} onChange={(e) => set('location', e.target.value)} placeholder="Ex.: A2-04" />
              </Field>
            </div>
            {isEdit && (
              <p className="mt-4 text-[12.5px] text-muted">
                Para alterar a quantidade em estoque, use <strong className="font-medium text-ink">Movimentar</strong> na tela do produto. Assim cada entrada e saída fica registrada.
              </p>
            )}
          </Panel>

          <Panel title="Descrição">
            <Textarea
              id="description"
              aria-label="Descrição"
              value={form.description}
              maxLength={5000}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Material, acabamento, medidas, cuidados e demais detalhes do produto."
              className="min-h-36"
            />
          </Panel>
        </div>

        <div className="order-first lg:sticky lg:top-6 lg:order-none">
          <Panel title="Fotos" aside={`${images.length} de ${MAX_IMAGES}`}>
            <ImageManager
              images={images}
              max={MAX_IMAGES}
              onAdd={handleAddImages}
              onRemove={handleRemoveImage}
              onMakeCover={handleMakeCover}
              uploading={upload.isPending}
            />
          </Panel>
        </div>
      </div>

      {/* Barra de acoes fixa */}
      <div className="sticky bottom-16 z-20 -mx-4 mt-6 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:bottom-0 lg:-mx-10 lg:px-10">
        <div className="flex items-center justify-end gap-2">
          <Link to={backHref}><Button variant="secondary">Cancelar</Button></Link>
          <Button type="submit" loading={saving} className="min-w-40">
            {isEdit ? 'Salvar alterações' : 'Cadastrar produto'}
          </Button>
        </div>
      </div>

      <NewCategoryModal
        open={newCategoryOpen}
        onOpenChange={setNewCategoryOpen}
        onCreated={(cid) => set('categoryId', String(cid))}
      />
    </form>
  );
}

function Panel({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-md border border-line bg-paper">
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <h2 className="font-semibold">{title}</h2>
        {aside && <span className="text-[12.5px] text-muted tabular">{aside}</span>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function NewCategoryModal({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated: (id: number) => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function create(e?: FormEvent) {
    e?.preventDefault();
    e?.stopPropagation();
    setSaving(true);
    setError(null);
    try {
      const c = await categoriesApi.create(name.trim());
      await queryClient.invalidateQueries({ queryKey: qk.categories });
      onCreated(c.id);
      setName('');
      onOpenChange(false);
      toast.success('Categoria criada');
    } catch (err) {
      setError(err instanceof ApiError ? (err.fields?.name ?? err.message) : 'Não foi possível criar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Nova categoria"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={() => create()} loading={saving} disabled={name.trim().length < 2}>Criar categoria</Button>
        </>
      }
    >
      <Field label="Nome" htmlFor="new-category" error={error ?? undefined}>
        <Input
          id="new-category"
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (name.trim().length >= 2) create();
            }
          }}
          autoFocus
        />
      </Field>
    </Modal>
  );
}
