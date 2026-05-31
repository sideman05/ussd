const path = require("path");
const dotenv = require("dotenv");
const { z } = require("zod");

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const envSchema = z
  .object({
    PORT: z.coerce.number().default(5000),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    JWT_SECRET: z.string().min(24, "JWT_SECRET must be at least 24 characters"),
    JWT_EXPIRES_IN: z.string().default("1d"),
    AT_USERNAME: z.string().optional().default(""),
    AT_API_KEY: z.string().optional().default(""),
    AT_SENDER_ID: z.string().optional().default(""),
    AT_ENABLE_REAL_SMS: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    SMS_SIMULATION_MODE: z
      .enum(["true", "false"])
      .default("true")
      .transform((value) => value === "true"),
    OFFER_EXPIRY_MINUTES: z.coerce.number().positive().default(2),
    PLATFORM_COMMISSION_RATE: z.coerce.number().min(0).max(1).default(0.1),
    CORS_ORIGIN: z.string().default("http://localhost:5173"),
  })
  .superRefine((value, ctx) => {
    if (value.AT_ENABLE_REAL_SMS && !value.SMS_SIMULATION_MODE) {
      if (!value.AT_USERNAME) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["AT_USERNAME"], message: "AT_USERNAME is required when real SMS is enabled" });
      }
      if (!value.AT_API_KEY) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["AT_API_KEY"], message: "AT_API_KEY is required when real SMS is enabled" });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const message = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
  throw new Error(`Invalid environment configuration: ${message}`);
}

module.exports = parsed.data;
