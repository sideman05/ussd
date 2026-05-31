const { PrismaClient } = require("@prisma/client");
const env = require("../config/env");
const logger = require("../utils/logger");

const prisma = new PrismaClient({
  log:
    env.NODE_ENV === "development"
      ? ["query", "info", "warn", "error"]
      : ["warn", "error"],
});

prisma.$on?.("error", (event) => {
  logger.error("Prisma error", event);
});

module.exports = prisma;
