process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/shehenanet_test";
process.env.JWT_SECRET = "test-secret-with-at-least-twenty-four-chars";

const { scoreDriver, isEligible, rankDriversForCargo } = require("../src/services/matching.service");

describe("matching service", () => {
  const cargo = { pickupArea: "Kariakoo", dropoffArea: "Sinza", weightKg: 120, requiredVehicle: "PICKUP" };

  test("filters by availability, route, capacity and vehicle", () => {
    expect(isEligible({ status: "AVAILABLE", capacityKg: 500, vehicleType: "PICKUP", routes: "Sinza" }, cargo)).toBe(true);
    expect(isEligible({ status: "OFFLINE", capacityKg: 500, vehicleType: "PICKUP", routes: "Sinza" }, cargo)).toBe(false);
    expect(isEligible({ status: "AVAILABLE", capacityKg: 50, vehicleType: "PICKUP", routes: "Sinza" }, cargo)).toBe(false);
    expect(isEligible({ status: "AVAILABLE", capacityKg: 500, vehicleType: "BODA", routes: "Sinza" }, cargo)).toBe(false);
    expect(isEligible({ status: "AVAILABLE", capacityKg: 500, vehicleType: "PICKUP", routes: "Mbezi" }, cargo)).toBe(false);
  });

  test("rewards verified nearby trusted drivers", () => {
    const high = scoreDriver({ currentArea: "Kariakoo", routes: "Sinza,Kariakoo", vehicleType: "PICKUP", capacityKg: 500, trustScore: 92, completedJobs: 30, cancelledJobs: 0, isVerified: true }, cargo);
    const low = scoreDriver({ currentArea: "Tabata", routes: "Sinza", vehicleType: "TRUCK", capacityKg: 2500, trustScore: 50, completedJobs: 1, cancelledJobs: 5, isVerified: false }, cargo);
    expect(high.score).toBeGreaterThan(low.score);
  });

  test("ranks top three drivers", async () => {
    const db = {
      driver: {
        findMany: jest.fn().mockResolvedValue([
          { id: "1", status: "AVAILABLE", capacityKg: 500, vehicleType: "PICKUP", routes: "Sinza", trustScore: 90, currentArea: "Kariakoo", completedJobs: 5, cancelledJobs: 0, isVerified: true },
          { id: "2", status: "AVAILABLE", capacityKg: 2500, vehicleType: "TRUCK", routes: "Sinza", trustScore: 70, currentArea: "Tabata", completedJobs: 50, cancelledJobs: 0, isVerified: true },
          { id: "3", status: "AVAILABLE", capacityKg: 500, vehicleType: "PICKUP", routes: "Sinza", trustScore: 60, currentArea: "Kariakoo", completedJobs: 0, cancelledJobs: 0, isVerified: false },
          { id: "4", status: "AVAILABLE", capacityKg: 1000, vehicleType: "PICKUP", routes: "Sinza", trustScore: 40, currentArea: "Kariakoo", completedJobs: 0, cancelledJobs: 0, isVerified: false },
        ]),
      },
    };

    const ranked = await rankDriversForCargo(cargo, 3, db);
    expect(ranked).toHaveLength(3);
    expect(ranked[0].driver.id).toBe("1");
  });
});
