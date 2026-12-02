import { describe, it, expect, vi } from "vitest";
import { cors, parseOrigins, requireAdmin } from "../src/http/middleware.js";

function mockRes() {
  return {
    headers: {},
    status: null,
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    writeHead(status) { this.status = status; },
    end(body) { this.body = body ? JSON.parse(body) : null; },
  };
}

describe("parseOrigins", () => {
  it("splits the list and drops trailing slashes", () => {
    expect(parseOrigins("https://a.app/, http://localhost:5173")).toEqual(["https://a.app", "http://localhost:5173"]);
  });
});

describe("cors", () => {
  it("only allows configured origins", () => {
    const mw = cors(["https://panel.app"]);
    const ok = mockRes();
    mw({ method: "POST", headers: { origin: "https://panel.app" } }, ok, () => {});
    expect(ok.headers["Access-Control-Allow-Origin"]).toBe("https://panel.app");

    const other = mockRes();
    mw({ method: "POST", headers: { origin: "https://evil.app" } }, other, () => {});
    expect(other.headers["Access-Control-Allow-Origin"]).toBeUndefined();
  });

  it("answers preflight requests without hitting the route", () => {
    const res = mockRes();
    const next = vi.fn();
    cors([])({ method: "OPTIONS", headers: {} }, res, next);
    expect(res.status).toBe(204);
    expect(next).not.toHaveBeenCalled();
  });
});

describe("requireAdmin", () => {
  const supabase = (userId, isAdmin) => ({
    auth: { getUser: async () => (userId ? { data: { user: { id: userId } }, error: null } : { data: null, error: { message: "bad" } }) },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: isAdmin ? { id: "u1" } : null }) }) }),
    }),
  });

  it("rejects requests without credentials", async () => {
    const res = mockRes();
    await requireAdmin({ supabase: supabase(null) })({ headers: {} }, res, () => {});
    expect(res.status).toBe(401);
  });

  it("accepts the server API key", async () => {
    const next = vi.fn();
    await requireAdmin({ supabase: supabase(null), apiKey: "secret" })({ headers: { "x-api-key": "secret" } }, mockRes(), next);
    expect(next).toHaveBeenCalled();
  });

  it("accepts a valid panel session and rejects non-admin users", async () => {
    const next = vi.fn();
    const req = { headers: { authorization: "Bearer token" } };
    await requireAdmin({ supabase: supabase("auth-1", true) })(req, mockRes(), next);
    expect(next).toHaveBeenCalled();
    expect(req.admin.userId).toBe("u1");

    const res = mockRes();
    await requireAdmin({ supabase: supabase("auth-2", false) })({ headers: { authorization: "Bearer t" } }, res, () => {});
    expect(res.status).toBe(403);
  });
});
