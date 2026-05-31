const asyncHandler = require("../../utils/asyncHandler");
const { success, created } = require("../../utils/response");
const authService = require("./auth.service");

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.validated.body, req.user);
  created(res, result, "User registered");
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.validated.body);
  success(res, result, "Login successful");
});

const me = asyncHandler(async (req, res) => {
  success(res, { user: req.user }, "Authenticated user");
});

module.exports = { register, login, me };
