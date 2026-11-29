import { useState, type FormEvent } from "react";
import { Warehouse } from "lucide-react";
import { Button } from "../components/ui/Button";
import { Field, TextInput } from "../components/ui/Field";
import { useAuth } from "../context/AuthContext";
import { toProblem } from "../services/http";

export default function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(username.trim(), password);
    } catch (err) {
      const problem = toProblem(err);
      setError(problem.status === 401 ? "Incorrect username or password." : problem.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-steel-900 px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-lg bg-white p-6 shadow-xl" aria-label="Sign in">
        <div className="flex items-center gap-2">
          <Warehouse className="size-6 text-action" aria-hidden />
          <h1 className="text-xl font-semibold">Warehouse Control</h1>
        </div>
        <p className="text-sm text-steel-600">Sign in with your warehouse account.</p>
        {error && <div role="alert" className="rounded-md bg-taken p-3 text-sm font-medium text-taken-ink">{error}</div>}
        <Field label="Username" htmlFor="username">
          <TextInput id="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
        </Field>
        <Field label="Password" htmlFor="password">
          <TextInput id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <Button type="submit" busy={busy} className="w-full">Sign in</Button>
      </form>
    </div>
  );
}
