const { z } = require("zod");
const { normalizeVehicle } = require("../../services/matching.service");

const vehicleSchema = z
  .string()
  .min(1)
  .transform((value) => normalizeVehicle(value))
  .pipe(z.enum(["BODA", "BAJAJI", "PICKUP", "TRUCK"]));

const codeParams = z.object({ code: z.string().min(3).max(30).transform((value) => value.toUpperCase()) });

const createCargoSchema = z.object({
  body: z.object({
    pickupArea: z.string().min(1).max(100),
    dropoffArea: z.string().min(1).max(100),
    weightKg: z.coerce.number().int().positive(),
    requiredVehicle: vehicleSchema,
    price: z.coerce.number().int().nonnegative(),
    customerPhone: z.string().min(9).max(30),
    customerName: z.string().max(100).optional(),
    receiverPhone: z.string().min(9).max(30).optional(),
    description: z.string().max(500).optional(),
  }),
  params: z.object({}).optional(),
  query: z.object({}).optional(),
});

const listCargoSchema = z.object({
  body: z.object({}).optional(),
  params: z.object({}).optional(),
  query: z.object({
    status: z.enum(["PENDING", "OFFERED", "ASSIGNED", "PICKED_UP", "DELIVERED", "CANCELLED", "FAILED"]).optional(),
  }).optional(),
});

const codeSchema = z.object({ body: z.object({}).optional(), params: codeParams, query: z.object({}).optional() });

const cancelSchema = z.object({
  body: z.object({ reason: z.string().max(300).optional() }).optional(),
  params: codeParams,
  query: z.object({}).optional(),
});

module.exports = { createCargoSchema, listCargoSchema, codeSchema, cancelSchema };
