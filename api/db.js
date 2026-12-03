import { verifySession } from "../server/auth.js";

const DEFAULT_DATABASE_URL =
  "libsql://kd-kosmeticos-edyinvesti.aws-us-west-2.turso.io";

function getPipelineUrl() {
  const raw = (process.env.TURSO_DATABASE_URL || DEFAULT_DATABASE_URL).trim();
  const httpBase = raw
    .replace(/^libsql:\/\//i, "https://")
    .replace(/^wss:\/\//i, "https://")
    .replace(/^ws:\/\//i, "http://")
    .replace(/\/+$/, "");
  return `${httpBase}/v2/pipeline`;
}

function encodeArg(value) {
  if (value === null || value === undefined) {
    return { type: "null" };
  }
  if (typeof value === "boolean") {
    return { type: "integer", value: value ? "1" : "0" };
  }
  if (typeof value === "bigint") {
    return { type: "integer", value: String(value) };
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return { type: "null" };
    return Number.isInteger(value)
      ? { type: "integer", value: String(value) }
      : { type: "float", value };
  }
  return { type: "text", value: String(value) };
}

function decodeCell(cell) {
  if (!cell || cell.type === "null") return null;
  if (cell.type === "integer" || cell.type === "float") return Number(cell.value);
  if (cell.type === "blob") return cell.base64 ?? null;
  return cell.value ?? null;
}

async function executeTursoSql(sql, args = []) {
  const authToken = (process.env.TURSO_AUTH_TOKEN || "").trim();
  const response = await fetch(getPipelineUrl(), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${authToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      requests: [
        {
          type: "execute",
          stmt: {
            sql,
            args: args.map(encodeArg),
          },
        },
        { type: "close" },
      ],
    }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data || !Array.isArray(data.results)) {
    throw new Error(data?.error || `Turso HTTP ${response.status}`);
  }

  const first = data.results[0];
  if (!first || first.type === "error") {
    throw new Error(first?.error?.message || "Erro ao executar SQL no Turso.");
  }

  const result = first.response?.result || {};
  const cols = Array.isArray(result.cols) ? result.cols.map(c => c.name) : [];
  const rawRows = Array.isArray(result.rows) ? result.rows : [];
  const rows = rawRows.map(row => {
    const obj = {};
    for (let i = 0; i < cols.length; i++) {
      obj[cols[i]] = decodeCell(row[i]);
    }
    return obj;
  });

  return {
    rows,
    rowsAffected: Number(result.affected_row_count || 0),
    lastInsertRowid: result.last_insert_rowid == null ? null : String(result.last_insert_rowid),
  };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método não permitido." });
  }

  if (!verifySession(req, process.env.SESSION_SECRET)) {
    return res.status(401).json({ error: "Sessão expirada. Entre novamente." });
  }

  if (!process.env.TURSO_AUTH_TOKEN) {
    return res.status(500).json({ error: "Banco de dados não configurado no servidor." });
  }

  try {
    const sql = req.body?.sql;
    const args = Array.isArray(req.body?.args) ? req.body.args : [];

    if (typeof sql !== "string" || !sql.trim()) {
      return res.status(400).json({ error: "Consulta inválida." });
    }

    const result = await executeTursoSql(sql, args);

    return res.status(200).json(result);
  } catch (error) {
    console.error("Erro na operação do banco:", error);
    return res.status(500).json({ error: "Não foi possível concluir a operação no banco." });
  }
}
