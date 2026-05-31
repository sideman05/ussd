const { z } = require("zod");
const { normalizeVehicle } = require("../../services/matching.service");

const vehicleSchema = z
  .string()
  .min(1)
  .transform((value) => normalizeVehicle(value))
  .pipe(z.enum(["BODA", "BAJAJI", "PICKUP", "TRUCK"]));

const statusSchema = z.enum(["OFFLINE", "AVAILABLE", "OFFERED_JOB", "ASSIGNED", "IN_TRANSIT", "SUSPENDED"]);

const idParams = z.object({ id: z.string().min(1) });

const createDriverSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100),
    phone: z.string().min(9).max(30),
    vehicleType: vehicleSchema,
    capacityKg: z.coerce.number().int().positive(),
    currentArea: z.string().min(1).max(100).optional(),
    routes: z.union([z.string(), z.array(z.string())]).optional(),
    status: statusSchema.optional(),
    trustScore: z.coerce.number().int().min(0).max(100).optional(),
    plateNumber: z.string().max(30).optional(),
    nationalId: z.string().max(50).optional(),
    isVerified: z.boolean().optional(),
  }),
  params: z.object({}).optional(),
  query: z.object({}).optional(),
});

const updateDriverSchema = z.object({
  body: createDriverSchema.shape.body.partial(),
  params: idParams,
  query: z.object({}).optional(),
});

const availabilitySchema = z.object({
  body: z.object({
    status: statusSchema,
    currentArea: z.string().min(1).max(100).optional(),
  }),
  params: idParams,
  query: z.object({}).optional(),
});

const verifySchema = z.object({
  body: z.object({ isVerified: z.boolean().default(true) }).default({ isVerified: true }),
  params: idParams,
  query: z.object({}).optional(),
});

const listDriversSchema = z.object({
  body: z.object({}).optional(),
  params: z.object({}).optional(),
  query: z.object({ status: statusSchema.optional(), vehicleType: vehicleSchema.optional() }).optional(),
});

const getDriverSchema = z.object({ body: z.object({}).optional(), params: idParams, query: z.object({}).optional() });

module.exports = {
  createDriverSchema,
  updateDriverSchema,
  availabilitySchema,
  verifySchema,
  listDriversSchema,
  getDriverSchema,
};
