import { isHttpsRequest, sessionCookie } from "../../server/auth.js";

export default function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método não permitido." });
  }

  res.setHeader("Set-Cookie", sessionCookie("", 0, isHttpsRequest(req)));
  return res.status(200).json({ authenticated: false });
}
