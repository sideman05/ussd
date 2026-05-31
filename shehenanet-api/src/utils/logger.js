const winston = require("winston");
const env = require("../config/env");

const logger = winston.createLogger({
  level: env.NODE_ENV === "production" ? "info" : "debug",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [new winston.transports.Console()],
});

logger.stream = {
  write(message) {
    logger.info(message.trim());
  },
};

module.exports = logger;
