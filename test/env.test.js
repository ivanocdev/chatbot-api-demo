import { describe, it, expect } from "vitest";
import { loadEnv } from "../src/config/env.js";

const full = {
  SUPABASE_URL: "https://x.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "k",
  META_ACCESS_TOKEN: "t",
  META_PHONE_NUMBER_ID: "1",
  META_VERIFY_TOKEN: "v",
  GROQ_API_KEY: "g",
};

describe("loadEnv", () => {
  it("lists every missing variable at once", () => {
    expect(() => loadEnv({ SUPABASE_URL: "x" })).toThrow(/SUPABASE_SERVICE_ROLE_KEY.*GROQ_API_KEY/);
  });

  it("applies defaults", () => {
    const env = loadEnv(full);
    expect(env.port).toBe(3000);
    expect(env.meta.apiVersion).toBe("v22.0");
  });
});
