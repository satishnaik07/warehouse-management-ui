import type { ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import type { Role } from "../types";

/** Friendly screen for a page the role may not open. The API enforces the same rule independently. */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  if (user && roles.includes(user.role)) return <>{children}</>;
  return (
    <div role="alert" className="mx-auto mt-10 max-w-md rounded-lg border border-steel-200 bg-white p-6 text-center">
      <ShieldAlert className="mx-auto size-8 text-taken-edge" aria-hidden />
      <h1 className="mt-3 text-lg font-semibold">Access denied</h1>
      <p className="mt-1 text-sm text-steel-600">Your role does not have access to this page.</p>
    </div>
  );
}
