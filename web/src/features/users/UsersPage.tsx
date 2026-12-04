import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, PencilLine, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '@/api/client';
import { usersApi } from '@/api/endpoints';
import { qk } from '@/api/query-keys';
import type { ManagedUser, Role } from '@/api/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Field, Input, Select } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAuth } from '@/features/auth/AuthProvider';
import { formatDateTime, initials } from '@/lib/format';
import { roleDescriptions, roleLabels } from '@/lib/permissions';

export function UsersPage() {
  const { user: me } = useAuth();
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: qk.users, queryFn: usersApi.list });
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [resetting, setResetting] = useState<ManagedUser | null>(null);

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Usuários"
        meta="Quem acessa o sistema e o que cada pessoa pode fazer."
        actions={<Button icon={<UserPlus className="size-4" />} onClick={() => setCreating(true)}>Adicionar usuário</Button>}
      />

      <div className="overflow-hidden rounded-md border border-line bg-paper">
        {isError ? (
          <div className="p-4"><ErrorState message={(error as Error).message} onRetry={() => refetch()} /></div>
        ) : isPending ? (
          <div className="divide-y divide-line">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full rounded-none" />)}</div>
        ) : (
          <ul className="divide-y divide-line">
            {data.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 sm:flex-nowrap">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${u.active ? 'bg-ink text-paper' : 'bg-sunken text-muted'}`}>
                  {initials(u.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {u.name}
                    {u.id === me?.id && <span className="ml-1.5 font-normal text-muted">(você)</span>}
                  </p>
                  <p className="truncate text-[12.5px] text-muted">{u.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={u.role === 'admin' ? 'ink' : 'neutral'}>{roleLabels[u.role]}</Badge>
                  {!u.active && <Badge tone="danger">Desativado</Badge>}
                  {u.active && u.mustChangePassword && <Badge tone="warn">Senha provisória</Badge>}
                </div>
                <p className="hidden w-40 text-[12.5px] text-muted lg:block">
                  {u.lastLoginAt ? `Último acesso ${formatDateTime(u.lastLoginAt)}` : 'Nunca acessou'}
                </p>
                <div className="flex">
                  <Button variant="quiet" size="icon-sm" onClick={() => setEditing(u)} aria-label={`Editar ${u.name}`}><PencilLine className="size-4" /></Button>
                  <Button variant="quiet" size="icon-sm" onClick={() => setResetting(u)} aria-label={`Redefinir senha de ${u.name}`}><KeyRound className="size-4" /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <dl className="mt-6 grid gap-3 text-[13px] sm:grid-cols-3">
        {(Object.keys(roleLabels) as Role[]).map((r) => (
          <div key={r}>
            <dt className="font-medium">{roleLabels[r]}</dt>
            <dd className="text-muted">{roleDescriptions[r]}</dd>
          </div>
        ))}
      </dl>

      {creating && <UserFormModal onClose={() => setCreating(false)} />}
      {editing && <UserFormModal user={editing} onClose={() => setEditing(null)} />}
      {resetting && <ResetPasswordModal user={resetting} onClose={() => setResetting(null)} />}
    </div>
  );
}

function UserFormModal({ user, onClose }: { user?: ManagedUser; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [role, setRole] = useState<Role>(user?.role ?? 'editor');
  const [active, setActive] = useState(user?.active ?? true);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: () => (user ? usersApi.update(user.id, { name, role, active }) : usersApi.create({ name, email, role, password })),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.users });
      toast.success(user ? 'Usuário atualizado' : 'Usuário adicionado', {
        description: user ? undefined : 'Ele vai criar uma senha própria no primeiro acesso.',
      });
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError) setErrors(err.fields ?? { _: err.message });
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    mutation.mutate();
  }

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title={user ? 'Editar usuário' : 'Adicionar usuário'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="user-form" loading={mutation.isPending}>{user ? 'Salvar alterações' : 'Adicionar usuário'}</Button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Nome" htmlFor="u-name" error={errors.name}>
          <Input id="u-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus />
        </Field>
        <Field label="E-mail" htmlFor="u-email" error={errors.email} hint={user ? 'O e-mail de acesso não pode ser alterado.' : undefined}>
          <Input id="u-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!!user} />
        </Field>
        <Field label="Perfil de acesso" htmlFor="u-role" hint={roleDescriptions[role]}>
          <Select id="u-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {(Object.keys(roleLabels) as Role[]).map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
          </Select>
        </Field>
        {!user && (
          <Field label="Senha provisória" htmlFor="u-pass" error={errors.password} hint="Mínimo de 8 caracteres, com letras e números. Será trocada no primeiro acesso.">
            <Input id="u-pass" type="text" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" />
          </Field>
        )}
        {user && (
          <label className="flex items-center gap-3 rounded-sm border border-line px-3 py-3">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-[18px] accent-ink" />
            <span>
              <span className="block font-medium">Acesso ativo</span>
              <span className="block text-[12.5px] text-muted">Desmarque para bloquear o acesso sem apagar o histórico.</span>
            </span>
          </label>
        )}
        {errors._ && <p className="text-[13px] text-danger">{errors._}</p>}
      </form>
    </Modal>
  );
}

function ResetPasswordModal({ user, onClose }: { user: ManagedUser; onClose: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => usersApi.resetPassword(user.id, password),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.users });
      toast.success('Senha redefinida', { description: `Informe a senha provisória para ${user.name}.` });
      onClose();
    },
    onError: (err) => setError(err instanceof ApiError ? (err.fields?.password ?? err.message) : 'Não foi possível redefinir.'),
  });
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title="Redefinir senha"
      description={user.name}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => mutation.mutate()} loading={mutation.isPending} disabled={password.length < 8}>Redefinir senha</Button>
        </>
      }
    >
      <Field label="Senha provisória" htmlFor="reset-pass" error={error ?? undefined} hint="O usuário deverá trocá-la no próximo acesso.">
        <Input id="reset-pass" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus autoComplete="off" />
      </Field>
    </Modal>
  );
}
