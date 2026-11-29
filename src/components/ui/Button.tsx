import type { ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

const styles: Record<Variant, string> = {
  primary: "bg-action text-white hover:bg-action-dark disabled:bg-steel-400",
  secondary: "bg-white text-steel-800 border border-steel-200 hover:bg-steel-100 disabled:text-steel-400",
  danger: "bg-taken-edge text-white hover:bg-taken-ink disabled:bg-steel-400",
  ghost: "text-steel-800 hover:bg-steel-100 disabled:text-steel-400",
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  busy?: boolean;
}

export function Button({ variant = "primary", busy, disabled, className = "", children, ...rest }: Props) {
  return (
    <button
      {...rest}
      disabled={disabled || busy}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${styles[variant]} ${className}`}
    >
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
