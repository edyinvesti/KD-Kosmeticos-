type DbInput = string | { sql: string; args?: unknown[] };

export const db = {
  async execute(input: DbInput): Promise<any> {
    const payload = typeof input === "string"
      ? { sql: input, args: [] }
      : { sql: input.sql, args: input.args ?? [] };

    const response = await fetch("/api/db", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.error || `Erro ao acessar o banco (${response.status}).`);
    }

    return result;
  }
};
