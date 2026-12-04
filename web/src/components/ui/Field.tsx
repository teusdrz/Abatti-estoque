import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export function Field({
  label, hint, error, children, className, htmlFor, optional,
}: {
  label: string; hint?: ReactNode; error?: string; children: ReactNode; className?: string; htmlFor?: string; optional?: boolean;
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-[13px] font-medium text-ink">
        {label}
        {optional && <span className="ml-1 font-normal text-subtle">opcional</span>}
      </label>
      {children}
      {error ? (
        <p className="text-[12.5px] text-danger" role="alert">{error}</p>
      ) : hint ? (
        <p className="text-[12.5px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

const control =
  'w-full rounded-sm border bg-paper px-3 text-ink placeholder:text-subtle transition-colors outline-none ' +
  'hover:border-line-strong focus:border-ink focus:ring-1 focus:ring-ink disabled:bg-canvas disabled:text-muted';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean; leading?: ReactNode }>(
  function Input({ className, invalid, leading, ...props }, ref) {
    const input = (
      <input
        ref={ref}
        className={cn(control, 'h-10', invalid ? 'border-danger' : 'border-line', leading && 'pl-9', className)}
        aria-invalid={invalid || undefined}
        {...props}
      />
    );
    if (!leading) return input;
    return (
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-subtle">{leading}</span>
        {input}
      </div>
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ className, invalid, ...props }, ref) {
    return <textarea ref={ref} className={cn(control, 'min-h-28 py-2.5 leading-relaxed', invalid ? 'border-danger' : 'border-line', className)} {...props} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  function Select({ className, invalid, children, ...props }, ref) {
    return (
      <div className={cn('relative', className)}>
        <select
          ref={ref}
          className={cn(control, 'h-10 appearance-none pr-9', invalid ? 'border-danger' : 'border-line')}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
      </div>
    );
  },
);

export const useFieldId = () => useId();
