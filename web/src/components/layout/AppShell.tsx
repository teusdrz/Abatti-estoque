import { NavLink, Outlet } from 'react-router';
import { useAuth } from '@/features/auth/AuthProvider';
import { cn } from '@/lib/cn';
import { isAdmin } from '@/lib/permissions';
import { LogoAbatti } from './Logo';
import { NAV_ITEMS } from './navigation';
import { UserMenu } from './UserMenu';

export function AppShell() {
  const { user } = useAuth();
  const items = NAV_ITEMS.filter((i) => !i.adminOnly || isAdmin(user));
  const mobileItems = items.filter((i) => !i.adminOnly);

  return (
    <div className="min-h-dvh">
      {/* Barra lateral - computador */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-ink text-paper lg:flex">
        <div className="px-6 pt-7 pb-9">
          <LogoAbatti className="h-9 w-auto" />
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 px-3" aria-label="Principal">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'group relative flex h-10 items-center gap-3 rounded-sm px-3 text-[14px] transition-colors',
                  isActive ? 'bg-paper/10 font-medium text-paper' : 'text-paper/60 hover:bg-paper/5 hover:text-paper',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute top-2 bottom-2 left-0 w-[2px] rounded-full bg-paper" aria-hidden />}
                  <Icon className="size-[18px]" strokeWidth={1.75} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-paper/10 p-3">
          <UserMenu variant="sidebar" />
        </div>
      </aside>

      {/* Barra superior - celular e tablet */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-ink px-4 text-paper lg:hidden">
        <LogoAbatti className="h-7 w-auto" />
        <UserMenu variant="topbar" />
      </header>

      <main className="pb-24 lg:pb-0 lg:pl-60">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </div>
      </main>

      {/* Navegacao inferior - celular */}
      <nav
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-paper/95 backdrop-blur lg:hidden"
        style={{ gridTemplateColumns: `repeat(${mobileItems.length}, minmax(0, 1fr))` }}
        aria-label="Principal"
      >
        {mobileItems.map(({ to, shortLabel, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn('flex h-16 flex-col items-center justify-center gap-1 text-[11px]', isActive ? 'font-semibold text-ink' : 'text-muted')
            }
          >
            {({ isActive }) => (
              <>
                <Icon className="size-[21px]" strokeWidth={isActive ? 2 : 1.6} />
                {shortLabel}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
