import type { ReactNode } from 'react';

/** Cabecalho de pagina: titulo na tipografia da marca + acoes a direita. */
export function PageHeader({ title, meta, actions }: { title: string; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-[34px] leading-[1.05] font-medium tracking-[-0.01em] sm:text-[40px]">{title}</h1>
        {meta && <p className="mt-1.5 text-muted">{meta}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
