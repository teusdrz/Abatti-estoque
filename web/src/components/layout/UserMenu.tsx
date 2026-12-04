import { useState } from 'react';
import { DropdownMenu } from 'radix-ui';
import { ChevronsUpDown, KeyRound, LogOut, Users } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import { ChangePasswordForm } from '@/features/auth/ChangePasswordForm';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { initials } from '@/lib/format';
import { isAdmin, roleLabels } from '@/lib/permissions';

const itemCls =
  'flex h-10 cursor-pointer items-center gap-2.5 rounded-sm px-3 text-[13.5px] outline-none data-[highlighted]:bg-sunken';

export function UserMenu({ variant }: { variant: 'sidebar' | 'topbar' }) {
  const { user, logout, setUser } = useAuth();
  const navigate = useNavigate();
  const [passwordOpen, setPasswordOpen] = useState(false);
  if (!user) return null;

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          className={cn(
            'flex items-center gap-3 rounded-md text-left outline-none',
            variant === 'sidebar' ? 'w-full px-2 py-2 hover:bg-paper/8 focus-visible:ring-1 focus-visible:ring-paper/50' : 'p-1',
          )}
          aria-label="Menu da conta"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-paper text-[12px] font-semibold text-ink">
            {initials(user.name)}
          </span>
          {variant === 'sidebar' && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium text-paper">{user.name}</span>
                <span className="block truncate text-[12px] text-paper/50">{roleLabels[user.role]}</span>
              </span>
              <ChevronsUpDown className="size-4 text-paper/50" />
            </>
          )}
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            side={variant === 'sidebar' ? 'top' : 'bottom'}
            align={variant === 'sidebar' ? 'start' : 'end'}
            sideOffset={8}
            className="animate-pop-in z-50 min-w-60 rounded-md border border-line bg-paper p-1.5 shadow-pop"
          >
            <div className="px-3 pt-2 pb-2.5">
              <p className="truncate font-medium">{user.name}</p>
              <p className="truncate text-[12.5px] text-muted">{user.email}</p>
            </div>
            <DropdownMenu.Separator className="my-1 h-px bg-line" />
            {isAdmin(user) && variant === 'topbar' && (
              <DropdownMenu.Item className={itemCls} onSelect={() => navigate('/usuarios')}>
                <Users className="size-4 text-muted" /> Usuários
              </DropdownMenu.Item>
            )}
            <DropdownMenu.Item className={itemCls} onSelect={() => setPasswordOpen(true)}>
              <KeyRound className="size-4 text-muted" /> Alterar senha
            </DropdownMenu.Item>
            <DropdownMenu.Item className={cn(itemCls, 'text-danger')} onSelect={() => logout()}>
              <LogOut className="size-4" /> Sair
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <Modal open={passwordOpen} onOpenChange={setPasswordOpen} title="Alterar senha" size="sm">
        <ChangePasswordForm
          onDone={(u) => {
            setUser(u);
            setPasswordOpen(false);
            toast.success('Senha alterada.');
          }}
        />
      </Modal>
    </>
  );
}
