import { useState, type FormEvent } from 'react';
import { ApiError } from '@/api/client';
import { authApi } from '@/api/endpoints';
import type { User } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';

export function ChangePasswordForm({ onDone, submitLabel = 'Salvar nova senha' }: { onDone: (u: User) => void; submitLabel?: string }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (next !== confirm) return setErrors({ confirm: 'As senhas não conferem.' });
    setErrors({});
    setLoading(true);
    try {
      const { user } = await authApi.changePassword(current, next);
      onDone(user);
    } catch (err) {
      if (err instanceof ApiError) {
        const field = (err.details as { field?: string } | undefined)?.field;
        setErrors(err.fields ?? (field ? { [field]: err.message } : { _: err.message }));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <Field label="Senha atual" htmlFor="current" error={errors.currentPassword}>
        <Input id="current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} invalid={!!errors.currentPassword} />
      </Field>
      <Field label="Nova senha" htmlFor="next" error={errors.newPassword} hint="Mínimo de 8 caracteres, com letras e números.">
        <Input id="next" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} invalid={!!errors.newPassword} />
      </Field>
      <Field label="Confirme a nova senha" htmlFor="confirm" error={errors.confirm}>
        <Input id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} invalid={!!errors.confirm} />
      </Field>
      {errors._ && <p className="text-[13px] text-danger">{errors._}</p>}
      <Button type="submit" size="lg" loading={loading} disabled={!current || !next || !confirm}>
        {submitLabel}
      </Button>
    </form>
  );
}
