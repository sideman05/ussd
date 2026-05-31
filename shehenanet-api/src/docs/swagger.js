const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const swaggerDefinition = {
  openapi: "3.0.0",
  info: {
    title: "ShehenaNet API",
    version: "1.0.0",
    description: "USSD/SMS logistics API for informal transporters and admin operators.",
  },
  servers: [{ url: "http://localhost:5000", description: "Local" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/health": { get: { security: [], summary: "Health check", responses: { 200: { description: "API is healthy" } } } },
    "/api/auth/register": { post: { security: [], summary: "Register first admin or an admin-created user", responses: { 201: { description: "User registered" } } } },
    "/api/auth/login": { post: { security: [], summary: "Login admin/operator", responses: { 200: { description: "JWT issued" } } } },
    "/api/auth/me": { get: { summary: "Current authenticated user", responses: { 200: { description: "User profile" } } } },
    "/api/drivers": { get: { summary: "List drivers", responses: { 200: { description: "Drivers" } } }, post: { summary: "Create driver", responses: { 201: { description: "Driver created" } } } },
    "/api/drivers/{id}": { get: { summary: "Get driver" }, patch: { summary: "Update driver" }, delete: { summary: "Suspend driver" } },
    "/api/drivers/{id}/availability": { patch: { summary: "Set driver availability" } },
    "/api/drivers/{id}/verify": { patch: { summary: "Verify driver" } },
    "/api/cargo": { get: { summary: "List cargo" }, post: { summary: "Create cargo and trigger matching" } },
    "/api/cargo/{code}": { get: { summary: "Get cargo by code" } },
    "/api/cargo/{code}/cancel": { patch: { summary: "Cancel cargo" } },
    "/api/cargo/{code}/events": { get: { summary: "Cargo events" } },
    "/api/cargo/{code}/offers": { get: { summary: "Cargo offers" } },
    "/api/offers": { get: { summary: "List offers" } },
    "/api/offers/{id}": { get: { summary: "Get offer" } },
    "/api/offers/{id}/expire": { post: { summary: "Expire offer" } },
    "/api/webhooks/sms": { post: { security: [], summary: "Africa's Talking incoming SMS webhook" } },
    "/api/sms/logs": { get: { summary: "SMS logs" } },
    "/api/webhooks/ussd": { post: { security: [], summary: "Africa's Talking USSD webhook" } },
    "/api/stats": { get: { summary: "Dashboard stats" } },
    "/api/stats/revenue": { get: { summary: "Revenue stats" } },
    "/api/stats/drivers": { get: { summary: "Driver stats" } },
    "/api/stats/cargo": { get: { summary: "Cargo stats" } },
  },
};

const spec = swaggerJsdoc({ swaggerDefinition, apis: [] });

function mountSwagger(app) {
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(spec, { explorer: true }));
}

module.exports = { spec, mountSwagger };
