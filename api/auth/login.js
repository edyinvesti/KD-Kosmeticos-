import { createSession, isHttpsRequest, safeEqual, sessionCookie } from "../../server/auth.js";

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método não permitido." });
  }

  const expectedUsername = process.env.SELLER_USERNAME || "vendedor";
  const expectedPassword = process.env.SELLER_PASSWORD;
  const sessionSecret = process.env.SESSION_SECRET;

  if (!expectedPassword || !sessionSecret) {
    return res.status(500).json({ error: "Login ainda não configurado no servidor." });
  }

  const username = req.body?.username;
  const password = req.body?.password;

  if (!safeEqual(username, expectedUsername) || !safeEqual(password, expectedPassword)) {
    return res.status(401).json({ error: "Usuário ou senha inválidos." });
  }

  const token = createSession(expectedUsername, sessionSecret);
  res.setHeader("Set-Cookie", sessionCookie(token, 43200, isHttpsRequest(req)));
  return res.status(200).json({ authenticated: true });
}
