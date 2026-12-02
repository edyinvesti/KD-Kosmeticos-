import { verifySession } from "../../server/auth.js";

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ authenticated: false });
  }

  const session = verifySession(req, process.env.SESSION_SECRET);
  return res.status(200).json({ authenticated: Boolean(session) });
}
