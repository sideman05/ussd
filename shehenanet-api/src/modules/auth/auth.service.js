const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../../lib/prisma");
const env = require("../../config/env");
const ApiError = require("../../utils/ApiError");

const userSelect = { id: true, name: true, email: true, role: true, createdAt: true, updatedAt: true };

function signToken(user) {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, { subject: user.id, expiresIn: env.JWT_EXPIRES_IN });
}

async function registerUser(input, actingUser = null) {
  const userCount = await prisma.user.count();

  if (userCount > 0) {
    if (!actingUser) throw new ApiError(401, "Only an authenticated admin can create more users");
    if (actingUser.role !== "ADMIN") throw new ApiError(403, "Only admins can create dashboard users");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const role = userCount === 0 ? "ADMIN" : input.role || "OPERATOR";

  const user = await prisma.user.create({
    data: { name: input.name, email: input.email, passwordHash, role },
    select: userSelect,
  });

  return { user, token: signToken(user) };
}

async function loginUser(input) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) throw new ApiError(401, "Invalid email or password");

  const matches = await bcrypt.compare(input.password, user.passwordHash);
  if (!matches) throw new ApiError(401, "Invalid email or password");

  const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt, updatedAt: user.updatedAt };
  return { user: safeUser, token: signToken(user) };
}

module.exports = { registerUser, loginUser, signToken };
