require("dotenv").config();

const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const demoDrivers = [
 
];

async function main() {
  const passwordHash = await bcrypt.hash("Password123!", 12);

  await prisma.revenue.deleteMany();
  await prisma.deliveryEvent.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.cargo.deleteMany();
  await prisma.smsLog.deleteMany();
  await prisma.uSSDSession.deleteMany();
  await prisma.driver.deleteMany();

  const admin = await prisma.user.upsert({
    where: { email: "admin@shehenanet.test" },
    update: {
      name: "ShehenaNet Admin",
      passwordHash,
      role: "ADMIN",
    },
    create: {
      name: "ShehenaNet Admin",
      email: "admin@shehenanet.test",
      passwordHash,
      role: "ADMIN",
    },
  });

  for (const driver of demoDrivers) {
    await prisma.driver.create({ data: driver });
  }

  const offeredDrivers = await prisma.driver.findMany({
    where: { phone: { in: ["+255712345678", "+255713333333", "+255714444444"] } },
    orderBy: { trustScore: "desc" },
  });

  const cargo = await prisma.cargo.create({
    data: {
      code: "SN200",
      pickupArea: "Kariakoo",
      dropoffArea: "Sinza",
      weightKg: 120,
      requiredVehicle: "PICKUP",
      price: 12000,
      commission: 1200,
      driverEarning: 10800,
      customerPhone: "+255626030989",
      customerName: "Demo Customer",
      receiverPhone: "+255626030989",
      description: "Katoni 5 za bidhaa",
      status: "OFFERED",
      otp: "8392",
      createdById: admin.id,
    },
  });

  await prisma.offer.createMany({
    data: offeredDrivers.map((driver, index) => ({
      cargoId: cargo.id,
      driverId: driver.id,
      status: "PENDING",
      score: 100 - index * 5,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    })),
  });

  await prisma.deliveryEvent.createMany({
    data: [
      { cargoId: cargo.id, eventType: "CARGO_CREATED", note: "Seed cargo created" },
      { cargoId: cargo.id, eventType: "OFFERS_SENT", note: "Seed SMS offers created" },
    ],
  });

  await prisma.smsLog.createMany({
    data: offeredDrivers.map((driver) => ({
      direction: "OUTBOUND",
      phone: driver.phone,
      message: `Kazi mpya #${cargo.code}: ${cargo.pickupArea} -> ${cargo.dropoffArea}, ${cargo.weightKg}kg, TZS ${cargo.price}. Reply YES ${cargo.code} kukubali.`,
      provider: "simulation",
      status: "SIMULATED",
      rawPayload: { seed: true, cargoCode: cargo.code },
    })),
  });

  console.log("Seed complete");
  console.log("Admin login: admin@shehenanet.test / Password123!");
  console.log("Demo SMS driver: +255712345678");
  console.log("Demo commands: YES SN200, PICKED SN200, DELIVER SN200 8392");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
