import { Navigate, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { AuthLayout } from './AuthLayout';
import { useAuth } from './AuthProvider';
import { ChangePasswordForm } from './ChangePasswordForm';

export function ForcePasswordPage() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return <Navigate to="/login" replace />;
  if (!user.mustChangePassword) return <Navigate to="/" replace />;

  return (
    <AuthLayout>
      <h1 className="font-display text-[36px] leading-none font-medium">Crie sua senha</h1>
      <p className="mt-2 text-muted">
        Olá, {user.name.split(' ')[0]}. Por segurança, troque a senha provisória antes de continuar.
      </p>
      <div className="mt-8">
        <ChangePasswordForm
          submitLabel="Salvar e entrar"
          onDone={(u) => {
            setUser(u);
            toast.success('Senha alterada.');
            navigate('/', { replace: true });
          }}
        />
      </div>
      <button onClick={logout} className="mt-6 text-[13px] text-muted underline-offset-2 hover:text-ink hover:underline">
        Sair e entrar com outra conta
      </button>
    </AuthLayout>
  );
}
