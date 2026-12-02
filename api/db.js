import { createClient } from "@libsql/client";
import { verifySession } from "../server/auth.js";

const databaseUrl = process.env.TURSO_DATABASE_URL ||
  "libsql://kd-kosmeticos-edyinvesti.aws-us-west-2.turso.io";

const client = createClient({
  url: databaseUrl,
  authToken: process.env.TURSO_AUTH_TOKEN
});

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "MÃ©todo nÃ£o permitido." });
  }

  if (!verifySession(req, process.env.SESSION_SECRET)) {
    return res.status(401).json({ error: "SessÃ£o expirada. Entre novamente." });
  }

  if (!process.env.TURSO_AUTH_TOKEN) {
    return res.status(500).json({ error: "Banco de dados nÃ£o configurado no servidor." });
  }

  try {
    const sql = req.body?.sql;
    const args = Array.isArray(req.body?.args) ? req.body.args : [];

    if (typeof sql !== "string" || !sql.trim()) {
      return res.status(400).json({ error: "Consulta invÃ¡lida." });
    }

    const result = await client.execute({ sql, args });
    const rows = result.rows.map(row => Object.fromEntries(Object.entries(row)));

    return res.status(200).json({
      rows,
      rowsAffected: Number(result.rowsAffected || 0),
      lastInsertRowid: result.lastInsertRowid == null ? null : String(result.lastInsertRowid)
    });
  } catch (error) {
    console.error("Erro na operaÃ§Ã£o do banco:", error);
    return res.status(500).json({ error: "NÃ£o foi possÃ­vel concluir a operaÃ§Ã£o no banco." });
  }
}
