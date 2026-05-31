const { z } = require("zod");

const roleSchema = z.enum(["ADMIN", "OPERATOR"]).default("OPERATOR");

const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100),
    email: z.string().email().transform((value) => value.toLowerCase()),
    password: z.string().min(8).max(128),
    role: roleSchema.optional(),
  }),
  params: z.object({}).optional(),
  query: z.object({}).optional(),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email().transform((value) => value.toLowerCase()),
    password: z.string().min(1),
  }),
  params: z.object({}).optional(),
  query: z.object({}).optional(),
});

module.exports = { registerSchema, loginSchema };
