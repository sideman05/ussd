const prisma = require("../../lib/prisma");
const { normalizePhone } = require("../../utils/formatPhone");
const { normalizeVehicle } = require("../../services/matching.service");
const { estimateDeliveryPrice } = require("../../services/deliveryPricing.service");
const { getDriverWallet, depositToWallet } = require("../../services/wallet.service");
const cargoService = require("../cargo/cargo.service");
const driverService = require("../drivers/driver.service");
const smsService = require("../sms/sms.service");

const vehicleMenu = "Chagua chombo:\n1. Boda\n2. Bajaji\n3. Pickup\n4. Truck";
const vehicleChoices = { 1: "BODA", 2: "BAJAJI", 3: "PICKUP", 4: "TRUCK" };

function con(message) {
  return `CON ${message}`;
}

function end(message) {
  return `END ${message}`;
}

function mainMenu() {
  return con("Karibu ShehenaNet\n1. Drivers\n2. Senders\n3. Exit");
}

function driversMenu() {
  return con("Drivers Menu\n1. Register\n2. Set Available\n3. Set Offline\n4. Confirm Pickup\n5. Confirm Delivery\n6. Deposit Money\n7. Check Balance\n8. Back");
}

function sendersMenu() {
  return con("Senders Menu\n1. Send Package\n2. Back");
}

async function saveSession(payload, lastMenu) {
  const sessionId = payload.sessionId || `${payload.phoneNumber || "unknown"}-${Date.now()}`;
  await prisma.uSSDSession.upsert({
    where: { sessionId },
    create: {
      sessionId,
      phoneNumber: normalizePhone(payload.phoneNumber),
      serviceCode: payload.serviceCode || "",
      text: payload.text || "",
      lastMenu,
    },
    update: {
      phoneNumber: normalizePhone(payload.phoneNumber),
      serviceCode: payload.serviceCode || "",
      text: payload.text || "",
      lastMenu,
    },
  });
}

async function registeredDriver(phoneNumber) {
  return driverService.findDriverByPhone(phoneNumber);
}

function validVehicle(value) {
  return ["BODA", "BAJAJI", "PICKUP", "TRUCK"].includes(value);
}

async function sendPackageFlow(parts, phoneNumber) {
  if (parts.length === 1) return con("Ingiza eneo la kuchukua mzigo, mfano Kariakoo");
  if (parts.length === 2) return con("Ingiza eneo la kufikisha mzigo, mfano Sinza");
  if (parts.length === 3) return con("Ingiza uzito wa mzigo kwa kg, mfano 120");
  if (parts.length === 4) return con(vehicleMenu);
  if (parts.length === 5) {
    const weightKg = Number(parts[3]);
    const { distanceKm, estimatedPrice } = estimateDeliveryPrice(parts[1], parts[2], weightKg);
    const distanceLabel = distanceKm ? `${distanceKm} km` : "umbali wa makadirio";
    return con(`Bei iliyokadiriwa kwa ${distanceLabel} ni TZS ${estimatedPrice}.\nEleza mzigo kwa kifupi, mfano Katoni 5 za bidhaa`);
  }

  const weightKg = Number(parts[3]);
  const requiredVehicle = vehicleChoices[parts[4]] || normalizeVehicle(parts[4]);
  const { estimatedPrice } = estimateDeliveryPrice(parts[1], parts[2], weightKg);
  const price = estimatedPrice;

  if (!Number.isFinite(weightKg) || weightKg <= 0) return end("Uzito sio sahihi. Tafadhali jaribu tena.");
  if (!validVehicle(requiredVehicle)) return end("Aina ya chombo sio sahihi. Tafadhali jaribu tena.");

  const result = await cargoService.createCargo(
    {
      pickupArea: parts[1],
      dropoffArea: parts[2],
      weightKg,
      requiredVehicle,
      price,
      customerPhone: phoneNumber,
      description: parts.slice(5).join(" ") || "Mzigo kupitia USSD",
    },
    null
  );

  const offerCount = result.offers.length;
  if (offerCount > 0) {
    return end(`Ombi limepokelewa #${result.cargo.code}. Tumetuma SMS offer kwa madereva ${offerCount}. Tutakutaarifu dereva akikubali.`);
  }

  return end(`Ombi limepokelewa #${result.cargo.code}. Hatukupata dereva anayefaa sasa, operator atafuatilia.`);
}

async function registrationFlow(parts, phoneNumber) {
  if (parts.length === 1) return con("Ingiza jina lako kamili");
  if (parts.length === 2) return con(vehicleMenu);
  if (parts.length === 3) return con("Ingiza uwezo wa kubeba kwa kg, mfano 500");
  if (parts.length === 4) return con("Ingiza eneo ulipo sasa, mfano Kariakoo");
  if (parts.length === 5) return con("Ingiza routes zako kwa comma, mfano Kariakoo,Sinza,Mbezi");
  if (parts.length === 6) return con("Ingiza plate number au 0 kuruka");

  const existing = await registeredDriver(phoneNumber);
  if (existing) return end(`Umeshasajiliwa kama ${existing.name}. Tuma AVAILABLE ENEO ukiwa tayari.`);

  const vehicleType = vehicleChoices[parts[2]] || normalizeVehicle(parts[2]);
  const plateNumber = parts[6] && parts[6] !== "0" ? parts[6] : null;

  const newDriver = await driverService.createDriver({
    name: parts[1],
    phone: phoneNumber,
    vehicleType,
    capacityKg: Number(parts[3]) || 0,
    currentArea: parts[4],
    routes: parts[5],
    plateNumber,
    status: "AVAILABLE",
    isVerified: false,
  });

  // Send registration SMs and initialize wallet
  try {
    await smsService.sendDriverRegistrationSms(newDriver);
    await prisma.driverWallet.create({ data: { driverId: newDriver.id, balance: 0 } }).catch(() => null);
  } catch (err) {
    // Log error but don't fail registration
    console.error("Failed to send registration SMS or create wallet", err);
  }

  return end("Usajili umekamilika. Operator atakuhakiki. Uko AVAILABLE kupata kazi zinazokufaa. weka hela ili kuanza kupokea kazi.");
}

async function availabilityFlow(parts, phoneNumber) {
  const driver = await registeredDriver(phoneNumber);
  if (!driver) return end("Hujasajiliwa. Chagua 2 kujiandikisha kama driver.");
  if (parts.length === 1) return con("Ingiza eneo ulipo sasa, mfano Kariakoo");
  const result = await smsService.setAvailable(driver, parts.slice(1).join(" "));
  return end(result.reply);
}

async function offlineFlow(phoneNumber) {
  const driver = await registeredDriver(phoneNumber);
  if (!driver) return end("Hujasajiliwa. Chagua 2 kujiandikisha kama driver.");
  const result = await smsService.setOffline(driver);
  return end(result.reply);
}

async function pickupFlow(parts, phoneNumber) {
  const driver = await registeredDriver(phoneNumber);
  if (!driver) return end("Hujasajiliwa. Chagua 2 kujiandikisha kama driver.");
  if (parts.length === 1) return con("Ingiza cargo code, mfano SN204");
  const result = await smsService.confirmPickup(driver, String(parts[1]).toUpperCase());
  return end(result.reply);
}

async function deliveryFlow(parts, phoneNumber) {
  const driver = await registeredDriver(phoneNumber);
  if (!driver) return end("Hujasajiliwa. Chagua 2 kujiandikisha kama driver.");
  if (parts.length === 1) return con("Ingiza cargo code, mfano SN204");
  if (parts.length === 2) return con("Ingiza OTP ya delivery kutoka kwa mteja");
  const result = await smsService.confirmDelivery(driver, String(parts[1]).toUpperCase(), parts[2]);
  return end(result.reply);
}

async function depositMoneyFlow(parts, phoneNumber) {
  const driver = await registeredDriver(phoneNumber);
  if (!driver) return end("Hujasajiliwa. Chagua 1 kujiandikisha kama driver.");
  if (parts.length === 1) return con("Ingiza kiasi cha kuweka (TZS), kuanzia5000");

  const amount = parseInt(parts[1], 10);
  if (!Number.isFinite(amount) || amount <= 0) return end("Kiasi sio sahihi. Tafadhali jaribu tena.");
  if (amount < 5000) return end("Kiasi cha chini ni TZS 5000.");
  if (amount > 1000000) return end("Kiasi cha juu ni TZS 1,000,000.");

  try {
    const result = await depositToWallet(driver.id, amount, "USSD wallet deposit");
    return end(`kuweka pesa kumekamilika. Salio jipya: TZS ${result.walletBalance}. Karibu kupokea kazi!`);
  } catch (err) {
    return end(`Hitilafu: ${err.message}. Tafadhali jaribu tena.`);
  }
}

async function checkBalanceFlow(phoneNumber) {
  const driver = await registeredDriver(phoneNumber);
  if (!driver) return end("Hujasajiliwa. Chagua 1 kujiandikisha kama driver.");

  try {
    const balance = await getDriverWallet(driver.id);
    return end(`Salio la akaunti yako: TZS ${balance}. Kuweka zaidi, tuma: *384*23842#`);
  } catch (err) {
    return end(`Hitilafu katika kusoma salio. Tafadhali jaribu tena.`);
  }
}

async function handleUssd(payload) {
  const text = String(payload.text || "").trim();
  const phoneNumber = normalizePhone(payload.phoneNumber);
  const parts = text ? text.split("*").map((part) => part.trim()) : [];
  const mainChoice = parts[0];
  const subChoice = parts[1];

  let response;

  // Main menu
  if (!mainChoice) {
    response = mainMenu();
  }
  // Exit option
  else if (mainChoice === "3") {
    response = end("Asante kwa kutumia ShehenaNet. Karibu tena!");
  }
  // Drivers section
  else if (mainChoice === "1") {
    if (!subChoice) {
      response = driversMenu();
    } else if (subChoice === "8") {
      response = mainMenu();
    } else if (subChoice === "1") {
      // Register driver
      const driverParts = ["1", ...parts.slice(2)];
      response = await registrationFlow(driverParts, phoneNumber);
    } else if (subChoice === "2") {
      // Set Available
      const availParts = ["1", ...parts.slice(2)];
      response = await availabilityFlow(availParts, phoneNumber);
    } else if (subChoice === "3") {
      // Set Offline
      response = await offlineFlow(phoneNumber);
    } else if (subChoice === "4") {
      // Confirm Pickup
      const pickupParts = ["1", ...parts.slice(2)];
      response = await pickupFlow(pickupParts, phoneNumber);
    } else if (subChoice === "5") {
      // Confirm Delivery
      const deliveryParts = ["1", ...parts.slice(2)];
      response = await deliveryFlow(deliveryParts, phoneNumber);
    } else if (subChoice === "6") {
      // Deposit Money
      const depositParts = ["1", ...parts.slice(2)];
      response = await depositMoneyFlow(depositParts, phoneNumber);
    } else if (subChoice === "7") {
      // Check Balance
      response = await checkBalanceFlow(phoneNumber);
    } else {
      response = end("Chaguo si sahihi. Tafadhali jaribu tena.");
    }
  }
  // Senders section
  else if (mainChoice === "2") {
    if (!subChoice) {
      response = sendersMenu();
    } else if (subChoice === "2") {
      response = mainMenu();
    } else if (subChoice === "1") {
      // Send package
      const senderParts = ["1", ...parts.slice(2)];
      response = await sendPackageFlow(senderParts, phoneNumber);
    } else {
      response = end("Chaguo si sahihi. Tafadhali jaribu tena.");
    }
  }
  // Invalid main choice
  else {
    response = end("Chaguo si sahihi. Tafadhali jaribu tena.");
  }

  await saveSession(payload, mainChoice || "MAIN");
  return response;
}

module.exports = { handleUssd, mainMenu, driversMenu, sendersMenu };
