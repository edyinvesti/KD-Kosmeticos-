import React, { useEffect, useState, type FormEvent, type ReactNode } from "react";

type Props = { children: ReactNode };

export default function AuthGate({ children }: Props) {
  const [status, setStatus] = useState<"checking" | "login" | "authenticated">("checking");
  const [username, setUsername] = useState("vendedor");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
      .then(response => response.json())
      .then(data => setStatus(data.authenticated ? "authenticated" : "login"))
      .catch(() => setStatus("login"));
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Não foi possível entrar.");

      setPassword("");
      setStatus("authenticated");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao entrar.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin"
    }).catch(() => undefined);

    setPassword("");
    setStatus("login");
  }

  if (status === "checking") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500">
        Verificando acesso...
      </div>
    );
  }

  if (status === "authenticated") {
    return (
      <>
        <button
          type="button"
          onClick={handleLogout}
          className="fixed right-4 top-4 z-[100] rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-md border border-slate-200 hover:bg-slate-50"
        >
          Sair
        </button>
        {children}
      </>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-8">
      <form onSubmit={handleLogin} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl border border-slate-200">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-100 text-pink-600">
            <span className="text-2xl font-black">KD</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">KD Cosméticos</h1>
          <p className="mt-2 text-sm text-slate-500">Entre para acessar seu painel</p>
        </div>

        <label className="mb-2 block text-sm font-semibold text-slate-700">Usuário</label>
        <input
          value={username}
          onChange={event => setUsername(event.target.value)}
          autoComplete="username"
          required
          className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-100"
        />

        <label className="mb-2 block text-sm font-semibold text-slate-700">Senha</label>
        <input
          type="password"
          value={password}
          onChange={event => setPassword(event.target.value)}
          autoComplete="current-password"
          required
          className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-100"
        />

        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-pink-600 px-4 py-3 font-semibold text-white hover:bg-pink-700 disabled:opacity-60"
        >
          {loading ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </main>
  );
}

