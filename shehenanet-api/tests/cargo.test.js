process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/shehenanet_test";
process.env.JWT_SECRET = "test-secret-with-at-least-twenty-four-chars";
process.env.PLATFORM_COMMISSION_RATE = "0.10";

const { calculateRevenue } = require("../src/services/revenue.service");
const { generateOtp, isValidOtp } = require("../src/services/otp.service");

describe("cargo support services", () => {
  test("calculates platform commission and driver earning", () => {
    expect(calculateRevenue(12000, 0.1)).toEqual({ deliveryAmount: 12000, commissionAmount: 1200, driverAmount: 10800 });
  });

  test("generates valid four-digit OTP", () => {
    const otp = generateOtp();
    expect(otp).toMatch(/^\d{4}$/);
    expect(isValidOtp(otp, otp)).toBe(true);
    expect(isValidOtp(otp, "0000")).toBe(otp === "0000");
  });
});
