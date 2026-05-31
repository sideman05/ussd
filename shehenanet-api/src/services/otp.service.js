function generateOtp() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function isValidOtp(expected, received) {
  return String(expected || "").trim() === String(received || "").trim();
}

async function generateCargoCode(db) {
  const count = await db.cargo.count();
  const base = 201 + count;

  for (let attempt = 0; attempt < 100; attempt += 1) {
    const code = `SN${base + attempt}`;
    const exists = await db.cargo.findUnique({ where: { code } });
    if (!exists) return code;
  }

  return `SN${Date.now().toString().slice(-6)}`;
}

module.exports = { generateOtp, isValidOtp, generateCargoCode };
