import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface FieldWrapperProps {
  label?: string;
  helperText?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

export function FieldWrapper({ label, helperText, error, children, className = '' }: FieldWrapperProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</label>
      )}
      {children}
      {error ? (
        <p className="text-[11px] text-rose-500">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">{helperText}</p>
      ) : null}
    </div>
  );
}

const CONTROL_BASE =
  'w-full rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-700/80 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-colors';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  wrapperClassName?: string;
}

export function Input({
  label,
  helperText,
  error,
  leftIcon,
  rightSlot,
  wrapperClassName = '',
  className = '',
  ...rest
}: InputProps) {
  return (
    <FieldWrapper label={label} helperText={helperText} error={error} className={wrapperClassName}>
      <div className="relative flex items-center">
        {leftIcon && <span className="absolute left-3 text-slate-400 pointer-events-none">{leftIcon}</span>}
        <input
          className={`${CONTROL_BASE} py-2 ${leftIcon ? 'pl-9' : 'px-3'} ${rightSlot ? 'pr-9' : 'pr-3'} ${className}`}
          {...rest}
        />
        {rightSlot && <div className="absolute right-2 flex items-center">{rightSlot}</div>}
      </div>
    </FieldWrapper>
  );
}

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
  wrapperClassName?: string;
}

export function TextArea({
  label,
  helperText,
  error,
  wrapperClassName = '',
  className = '',
  ...rest
}: TextAreaProps) {
  return (
    <FieldWrapper label={label} helperText={helperText} error={error} className={wrapperClassName}>
      <textarea className={`${CONTROL_BASE} px-3 py-2 ${className}`} {...rest} />
    </FieldWrapper>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  options: SelectOption[];
  wrapperClassName?: string;
}

export function Select({ label, helperText, options, wrapperClassName = '', className = '', ...rest }: SelectProps) {
  return (
    <FieldWrapper label={label} helperText={helperText} className={wrapperClassName}>
      <select className={`${CONTROL_BASE} px-3 py-2 cursor-pointer ${className}`} {...rest}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-white dark:bg-slate-900">
            {opt.label}
          </option>
        ))}
      </select>
    </FieldWrapper>
  );
}
