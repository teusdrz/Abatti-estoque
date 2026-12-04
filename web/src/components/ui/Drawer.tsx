import type { ReactNode } from 'react';
import { Dialog } from 'radix-ui';

/** Painel lateral (computador) que ocupa a tela inteira no celular. */
export function Drawer({
  open, onOpenChange, title, children, width = 'sm:max-w-[600px]',
}: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; children: ReactNode; width?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="animate-fade-in fixed inset-0 z-40 bg-ink/30" />
        <Dialog.Content
          className={`animate-drawer-in fixed inset-y-0 right-0 z-40 flex w-full flex-col bg-paper shadow-drawer outline-none ${width}`}
          aria-describedby={undefined}
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const DrawerClose = Dialog.Close;
