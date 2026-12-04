import { forwardRef, useRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const fmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MAX_DIGITS = 12;

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  value: number | null;
  onValueChange: (cents: number | null) => void;
  invalid?: boolean;
  allowEmpty?: boolean;
}

/**
 * Campo de valor em reais. Digita-se apenas numeros e o campo formata sozinho:
 * 1 -> 0,01 | 1290 -> 12,90 | 129090 -> 1.290,90. O valor e devolvido em centavos.
 * Ao entrar no campo, o primeiro numero digitado substitui o valor (como em uma planilha);
 * Backspace apaga o ultimo digito.
 */
export const CurrencyInput = forwardRef<HTMLInputElement, Props>(function CurrencyInput(
  { value, onValueChange, invalid, allowEmpty, className, onFocus, onKeyDown, onBlur, ...props },
  ref,
) {
  const replaceNext = useRef(false);
  const digits = value === null ? '' : String(value);

  const emit = (d: string) => {
    const clean = d.replace(/^0+(?=\d)/, '').slice(0, MAX_DIGITS);
    if (!clean) onValueChange(allowEmpty ? null : 0);
    else onValueChange(parseInt(clean, 10));
  };

  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">R$</span>
      <input
        ref={ref}
        inputMode="numeric"
        autoComplete="off"
        value={value === null ? '' : fmt.format(value / 100)}
        onChange={(e) => {
          // Caminho usado ao colar texto e em teclados de celular.
          replaceNext.current = false;
          emit(e.target.value.replace(/\D/g, ''));
        }}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
          if (/^\d$/.test(e.key)) {
            e.preventDefault();
            emit((replaceNext.current ? '' : digits) + e.key);
            replaceNext.current = false;
          } else if (e.key === 'Backspace' || e.key === 'Delete') {
            e.preventDefault();
            emit(replaceNext.current ? '' : digits.slice(0, -1));
            replaceNext.current = false;
          }
        }}
        onFocus={(e) => {
          replaceNext.current = true;
          const el = e.target;
          requestAnimationFrame(() => el.select());
          onFocus?.(e);
        }}
        onBlur={(e) => {
          replaceNext.current = false;
          onBlur?.(e);
        }}
        className={cn(
          'tabular h-10 w-full rounded-sm border bg-paper pr-3 pl-10 text-right text-ink outline-none transition-colors',
          'hover:border-line-strong focus:border-ink focus:ring-1 focus:ring-ink',
          invalid ? 'border-danger' : 'border-line',
          className,
        )}
        {...props}
      />
    </div>
  );
});
