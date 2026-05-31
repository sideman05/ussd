const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const env = require("./config/env");
const corsOptions = require("./config/cors");
const logger = require("./utils/logger");
const { success } = require("./utils/response");
const { standardLimiter } = require("./middleware/rateLimit.middleware");
const { notFound, errorHandler } = require("./middleware/error.middleware");
const { mountSwagger } = require("./docs/swagger");

const authRoutes = require("./modules/auth/auth.routes");
const driverRoutes = require("./modules/drivers/driver.routes");
const cargoRoutes = require("./modules/cargo/cargo.routes");
const offerRoutes = require("./modules/offers/offer.routes");
const smsRoutes = require("./modules/sms/sms.routes");
const ussdRoutes = require("./modules/ussd/ussd.routes");
const statsRoutes = require("./modules/stats/stats.routes");

const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));
app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev", { stream: logger.stream }));
app.use(standardLimiter);

app.get("/health", (_req, res) => {
  success(res, {
    service: "ShehenaNet API",
    status: "up",
    environment: env.NODE_ENV,
    smsMode: env.AT_ENABLE_REAL_SMS && !env.SMS_SIMULATION_MODE ? "africastalking" : "simulation",
    time: new Date().toISOString(),
  });
});

mountSwagger(app);

app.use("/api/auth", authRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/cargo", cargoRoutes);
app.use("/api/offers", offerRoutes);
app.use("/api", smsRoutes);
app.use("/api", ussdRoutes);
app.use("/api/stats", statsRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
