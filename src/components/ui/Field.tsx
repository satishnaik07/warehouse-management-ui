import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

const control =
  "mt-1 block min-h-10 w-full rounded-md border bg-white px-3 text-sm focus:border-action focus:outline-none focus:ring-2 focus:ring-action/30";

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

export function Field({ label, htmlFor, error, hint, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="text-sm font-medium">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-steel-600">{hint}</p>}
      {error && <p id={`${htmlFor}-error`} className="mt-1 text-xs font-medium text-taken-ink">{error}</p>}
    </div>
  );
}

export function TextInput({ id, error, ...rest }: InputHTMLAttributes<HTMLInputElement> & { id: string; error?: string }) {
  return (
    <input
      id={id}
      {...rest}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`${control} ${error ? "border-taken-edge" : "border-steel-200"}`}
    />
  );
}

export function SelectInput({ id, error, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { id: string; error?: string }) {
  return (
    <select
      id={id}
      {...rest}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`${control} ${error ? "border-taken-edge" : "border-steel-200"}`}
    >
      {children}
    </select>
  );
}
