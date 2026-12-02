// Reads and validates configuration once at startup, so a missing variable
// fails fast with a clear message instead of breaking on the first message.

const REQUIRED = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "META_ACCESS_TOKEN",
  "META_PHONE_NUMBER_ID",
  "META_VERIFY_TOKEN",
  "GROQ_API_KEY",
];

export function loadEnv(source = process.env) {
  const missing = REQUIRED.filter((key) => !source[key]);
  if (missing.length) {
    throw new Error(`Faltan variables de entorno: ${missing.join(", ")}`);
  }

  return {
    port: Number(source.PORT) || 3000,
    corsOrigins: source.CORS_ORIGINS || "http://localhost:5173",
    adminApiKey: source.ADMIN_API_KEY || null,
    meta: {
      accessToken: source.META_ACCESS_TOKEN,
      phoneNumberId: source.META_PHONE_NUMBER_ID,
      verifyToken: source.META_VERIFY_TOKEN,
      apiVersion: source.META_API_VERSION || "v22.0",
    },
    aiProvider: source.AI_PROVIDER || "groq",
  };
}
