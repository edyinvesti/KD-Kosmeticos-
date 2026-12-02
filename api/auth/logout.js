import { COOKIE_NAME, sessionCookie } from "../../server/auth.js";

export default function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "MÃ©todo nÃ£o permitido." });
  }

  res.setHeader("Set-Cookie", sessionCookie("", 0));
  return res.status(200).json({ authenticated: false });
}
