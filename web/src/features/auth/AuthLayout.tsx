import type { ReactNode } from 'react';
import { LogoAbatti, MonogramA } from '@/components/layout/Logo';

/**
 * Tela de acesso: painel preto com o "A" da marca em escala monumental, cortado pela borda,
 * e o formulario em fundo branco. No celular o painel vira uma faixa superior.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper lg:flex-row">
      <aside className="relative flex h-44 shrink-0 items-end overflow-hidden bg-ink px-6 pb-6 text-paper sm:h-56 lg:h-auto lg:w-[46%] lg:items-stretch lg:p-12">
        <MonogramA className="pointer-events-none absolute -right-[6%] -bottom-[18%] h-[150%] text-paper/[0.07] lg:-right-[14%] lg:-bottom-[10%] lg:h-[118%]" />
        <div className="relative flex w-full flex-col justify-between">
          <LogoAbatti className="h-12 w-auto self-start sm:h-14 lg:h-16" />
          <p className="hidden max-w-xs text-[15px] leading-relaxed text-paper/60 lg:block">
            Estoque, fotos e tabela de valores de todos os produtos em um só lugar.
          </p>
        </div>
      </aside>
      <main className="flex flex-1 items-start justify-center px-6 py-10 sm:items-center lg:px-16">
        <div className="w-full max-w-[380px]">{children}</div>
      </main>
    </div>
  );
}
