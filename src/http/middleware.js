// HTTP helpers for the bot's REST endpoints (the server is polka, from builderbot).

import { timingSafeEqual } from "node:crypto";

export function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

/** Parses CORS_ORIGINS="https://a.com, https://b.com" and drops trailing slashes. */
export function parseOrigins(value = "") {
  return value
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

export function cors(allowedOrigins) {
  const allowed = new Set(allowedOrigins);
  return (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowed.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Api-Key");
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }
    next();
  };
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Protects endpoints that act on behalf of the business (send WhatsApp
 * messages, block users, trigger reminders).
 *
 * Two ways in:
 *  - Panel users: `Authorization: Bearer <supabase access token>`. The token is
 *    verified with Supabase and the user must exist in `users` with an auth id
 *    (that's how panel admins are stored).
 *  - Server-to-server (cron, scripts): `X-Api-Key: <ADMIN_API_KEY>`.
 */
export function requireAdmin({ supabase, apiKey }) {
  return async (req, res, next) => {
    try {
      const key = req.headers["x-api-key"];
      if (apiKey && key && safeEqual(key, apiKey)) return next();

      const header = req.headers.authorization || "";
      const token = header.startsWith("Bearer ") ? header.slice(7) : null;
      if (!token) return sendJson(res, 401, { success: false, error: "No autorizado" });

      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data?.user) return sendJson(res, 401, { success: false, error: "Sesión inválida" });

      const { data: admin } = await supabase
        .from("users")
        .select("id")
        .eq("id_auth", data.user.id)
        .maybeSingle();
      if (!admin) return sendJson(res, 403, { success: false, error: "Sin permisos" });

      req.admin = { authId: data.user.id, userId: admin.id };
      return next();
    } catch (err) {
      console.error("Error validando sesión:", err.message);
      return sendJson(res, 500, { success: false, error: "Error interno" });
    }
  };
}
