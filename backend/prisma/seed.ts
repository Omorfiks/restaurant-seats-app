import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // demo org around central Moscow-ish coordinates (can be changed later)
  const org = await prisma.organization.upsert({
    where: { id: "demo-org" },
    update: {},
    create: {
      id: "demo-org",
      name: "Demo Coffee",
      description: "Тестовое заведение для MVP",
      address: "Москва, центр",
      lat: 55.751244,
      lng: 37.618423,
      totalCapacity: 30,
      occupiedNow: 12,
      telegramUrl: "https://t.me/",
      vkUrl: "https://vk.com/",
    },
  });

  await prisma.organization.upsert({
    where: { id: "demo-org-2" },
    update: {},
    create: {
      id: "demo-org-2",
      name: "Demo Restaurant",
      description: "Ещё одно тестовое заведение",
      address: "Москва, рядом",
      lat: 55.7558,
      lng: 37.6173,
      totalCapacity: 80,
      occupiedNow: 50,
      telegramUrl: "https://t.me/",
      vkUrl: "https://vk.com/",
    },
  });

  const passwordHash = await bcrypt.hash("demo", 10);
  await prisma.user.upsert({
    where: { email: "operator@demo.local" },
    update: {
      passwordHash,
      role: "OPERATOR",
      orgId: org.id,
    },
    create: {
      email: "operator@demo.local",
      passwordHash,
      role: "OPERATOR",
      orgId: org.id,
    },
  });

  console.log("Seed complete: operator@demo.local / [пароль скрыт]");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });






