import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function hashArgon2id(password) {
  const salt = crypto.randomBytes(16);
  const memory = 19456;
  const passes = 2;
  const parallelism = 1;
  const tagLength = 32;
  const derived = crypto.argon2Sync("argon2id", {
    message: password,
    nonce: salt,
    parallelism,
    tagLength,
    memory,
    passes,
  });
  return `$argon2id$v=19$m=${memory},t=${passes},p=${parallelism}$${salt.toString("base64")}$${derived.toString("base64")}`;
}

async function main() {
  const email = (process.env.ADMIN_EMAIL || "admin@bepbanhcotien.com").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const role = process.env.ADMIN_ROLE || "FOUNDER";
  const name = process.env.ADMIN_NAME || "Admin — Bếp Bánh Cô Tiên";
  const mustChangePassword = process.env.ADMIN_MUST_CHANGE_PASSWORD === "true";

  if (!password || password.length < 8) {
    console.error("[seed-admin] ADMIN_PASSWORD must be provided via environment variable (>= 8 chars).");
    process.exit(1);
  }

  const passwordHash = hashArgon2id(password);
  const user = await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name,
      role,
      status: "ACTIVE",
      passwordHash,
      emailVerifiedAt: new Date(),
      mustChangePassword,
      authAccounts: {
        create: { provider: "EMAIL", providerAccountId: email },
      },
      customerProfile: { create: {} },
      rewardAccount: { create: { balancePoints: 0 } },
      notificationPreference: { create: {} },
    },
    update: {
      name,
      role,
      status: "ACTIVE",
      passwordHash,
      emailVerifiedAt: new Date(),
      mustChangePassword,
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorUserId: user.id,
      action: "ADMIN_PROVISIONED",
      targetType: "User",
      targetId: user.id,
      afterJson: { email: user.email, role: user.role },
    },
  });

  console.log(`[seed-admin] Provisioned ${user.role} account: ${user.email}`);
}

main()
  .catch((err) => {
    console.error("[seed-admin] Error:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
