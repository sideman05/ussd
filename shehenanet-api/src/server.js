const app = require("./app");
const env = require("./config/env");
const prisma = require("./lib/prisma");
const logger = require("./utils/logger");

const server = app.listen(env.PORT, () => {
  logger.info(`ShehenaNet API running on http://localhost:${env.PORT}`);
});

async function shutdown(signal) {
  logger.info(`${signal} received. Shutting down gracefully.`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled promise rejection", { reason });
});

process.on("uncaughtException", (error) => {
  logger.error("Uncaught exception", { stack: error.stack });
  process.exit(1);
});
