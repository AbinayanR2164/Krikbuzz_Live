const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const adminHash = await bcrypt.hash("Admin@1234", 10);
  const fanHash = await bcrypt.hash("Fan@1234", 10);

  await prisma.user.upsert({
    where: { email: "admin@krikbuzz.live" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@krikbuzz.live",
      passwordHash: adminHash,
      role: "admin",
    },
  });

  await prisma.user.upsert({
    where: { email: "fan@krikbuzz.live" },
    update: {},
    create: {
      name: "Demo Fan",
      email: "fan@krikbuzz.live",
      passwordHash: fanHash,
      role: "fan",
    },
  });

  await prisma.match.upsert({
    where: { id: "demo" },
    update: {},
    create: {
      id: "demo",
      title: "IND vs AUS — Live Demo T5",
      teamA: "IND",
      teamB: "AUS",
      battingTeam: "IND",
      bowlingTeam: "AUS",
      innings: 1,
      oversLimit: 5,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      lastSeq: 0,
      status: "live",
    },
  });

  console.log("Seed complete: demo match + admin/fan test accounts ready.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
