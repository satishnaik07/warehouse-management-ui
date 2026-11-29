import { useState, type FormEvent } from "react";
import { KeyRound, UserMinus, UserPlus, UserCheck } from "lucide-react";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Dialog } from "../components/ui/Dialog";
import { Field, SelectInput, TextInput } from "../components/ui/Field";
import { Card, ErrorState, Loading, PageTitle } from "../components/ui/Feedback";
import { useToast } from "../components/ui/Toast";
import { useAsync } from "../hooks/useAsync";
import { ROLE_LABEL } from "../lib/format";
import { usersApi } from "../services/api";
import { toProblem } from "../services/http";
import type { Role, User } from "../types";

type AssignableRole = Exclude<Role, "admin">;

function CreateUserDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (u: User) => void }) {
  const [form, setForm] = useState<{ username: string; password: string; role: AssignableRole }>({ username: "", password: "", role: "technician" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const user = await usersApi.create({ ...form, username: form.username.trim() });
      setForm({ username: "", password: "", role: "technician" });
      onCreated(user);
    } catch (err) {
      const problem = toProblem(err);
      const fields = Object.fromEntries(Object.entries(problem.fieldErrors).map(([k, v]) => [k, v.join(" ")]));
      setErrors(Object.keys(fields).length ? fields : { form: problem.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} title="Add user" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {errors.form && <div role="alert" className="rounded-md bg-taken p-3 text-sm font-medium text-taken-ink">{errors.form}</div>}
        <Field label="Username" htmlFor="new-username" error={errors.username}>
          <TextInput id="new-username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} error={errors.username} required autoComplete="off" />
        </Field>
        <Field label="Password" htmlFor="new-password" error={errors.password} hint="At least 8 characters, not a common password.">
          <TextInput id="new-password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} required autoComplete="new-password" />
        </Field>
        <Field label="Role" htmlFor="new-role" error={errors.role}>
          <SelectInput id="new-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as AssignableRole })}>
            <option value="technician">Technician (load and unload)</option>
            <option value="auditor">Auditor (read-only and dashboard)</option>
          </SelectInput>
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" busy={busy}>Create user</Button>
        </div>
      </form>
    </Dialog>
  );
}

function PasswordDialog({ target, onClose, onDone }: { target: User | null; onClose: () => void; onDone: (u: User) => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!target) return;
    setBusy(true);
    setError(null);
    try {
      await usersApi.setPassword(target.id, password);
      setPassword("");
      onDone(target);
    } catch (err) {
      const problem = toProblem(err);
      setError(problem.fieldErrors.password?.join(" ") ?? problem.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={target !== null} title={`Reset password for ${target?.username ?? ""}`} onClose={() => { setPassword(""); setError(null); onClose(); }}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="New password" htmlFor="reset-password" error={error ?? undefined} hint="At least 8 characters, not a common password.">
          <TextInput id="reset-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} error={error ?? undefined} required autoComplete="new-password" />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" busy={busy}>Set password</Button>
        </div>
      </form>
    </Dialog>
  );
}

export default function UsersPage() {
  const { data, error, loading, reload } = useAsync(usersApi.list);
  const toast = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [passwordFor, setPasswordFor] = useState<User | null>(null);
  const [removeFor, setRemoveFor] = useState<User | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  if (loading && !data) return <Loading label="Loading users…" />;
  if (!data) return <ErrorState message={error?.message ?? "Could not load users."} onRetry={reload} />;

  async function changeRole(user: User, role: AssignableRole) {
    try {
      await usersApi.update(user.id, { role });
      toast("success", `${user.username} is now ${ROLE_LABEL[role]}.`);
    } catch (e) {
      toast("error", toProblem(e).message);
    }
    await reload();
  }

  async function restore(user: User) {
    try {
      await usersApi.update(user.id, { is_active: true });
      toast("success", `Access restored for ${user.username}.`);
    } catch (e) {
      toast("error", toProblem(e).message);
    }
    await reload();
  }

  async function remove() {
    if (!removeFor) return;
    setRemoveError(null);
    try {
      await usersApi.removeAccess(removeFor.id);
      toast("success", `Access removed for ${removeFor.username}.`);
      setRemoveFor(null);
      await reload();
    } catch (e) {
      setRemoveError(toProblem(e).message);
    }
  }

  return (
    <>
      <PageTitle
        title="User management"
        subtitle="Create accounts, change roles, reset passwords and remove access."
        action={<Button onClick={() => setCreateOpen(true)}><UserPlus className="size-4" aria-hidden /> Add user</Button>}
      />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm" data-testid="user-table">
            <thead className="text-steel-600"><tr><th className="py-1 pr-3">Username</th><th className="pr-3">Role</th><th className="pr-3">Access</th><th className="text-right">Actions</th></tr></thead>
            <tbody>
              {data.map((u) => {
                const isAdmin = u.role === "admin";
                return (
                  <tr key={u.id} className="border-t border-steel-100" data-testid={`user-row-${u.username}`}>
                    <td className="py-2 pr-3 font-medium">{u.username}</td>
                    <td className="pr-3">
                      {isAdmin ? ROLE_LABEL.admin : (
                        <SelectInput id={`role-${u.id}`} aria-label={`Role for ${u.username}`} value={u.role} disabled={!u.is_active} onChange={(e) => changeRole(u, e.target.value as AssignableRole)}>
                          <option value="technician">Technician</option>
                          <option value="auditor">Auditor</option>
                        </SelectInput>
                      )}
                    </td>
                    <td className="pr-3">
                      <span className={`rounded px-2 py-0.5 text-xs font-semibold ${u.is_active ? "bg-free text-free-ink" : "bg-taken text-taken-ink"}`}>{u.is_active ? "Active" : "Access removed"}</span>
                    </td>
                    <td className="py-2 text-right">
                      {isAdmin ? <span className="text-xs text-steel-600">Protected account</span> : (
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button variant="secondary" onClick={() => setPasswordFor(u)} aria-label={`Reset password for ${u.username}`}><KeyRound className="size-4" aria-hidden /> Reset password</Button>
                          {u.is_active ? (
                            <Button variant="secondary" onClick={() => { setRemoveError(null); setRemoveFor(u); }} aria-label={`Remove access for ${u.username}`}><UserMinus className="size-4" aria-hidden /> Remove access</Button>
                          ) : (
                            <Button variant="secondary" onClick={() => restore(u)} aria-label={`Restore access for ${u.username}`}><UserCheck className="size-4" aria-hidden /> Restore access</Button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-steel-600">Administrator accounts are protected: they cannot be edited or removed here, so the warehouse can never be left without an admin.</p>
      </Card>

      <CreateUserDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreated={async (u) => { setCreateOpen(false); toast("success", `User ${u.username} created.`); await reload(); }} />
      <PasswordDialog target={passwordFor} onClose={() => setPasswordFor(null)} onDone={(u) => { setPasswordFor(null); toast("success", `Password updated for ${u.username}.`); }} />
      <ConfirmDialog open={removeFor !== null} title="Remove access?" confirmLabel="Remove access" onConfirm={remove} onClose={() => setRemoveFor(null)}>
        <p><strong>{removeFor?.username}</strong> will no longer be able to sign in, and any current session stops working. Their history is kept. You can restore access later.</p>
        {removeError && <div role="alert" className="rounded-md bg-taken p-3 font-medium text-taken-ink">{removeError}</div>}
      </ConfirmDialog>
    </>
  );
}
