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
  const email = (process.env.FOUNDER_EMAIL || "admin@bepbanhcotien.com").trim().toLowerCase();
  const initialPassword = process.env.FOUNDER_INITIAL_PASSWORD;

  if (!initialPassword || initialPassword.length < 12) {
    console.error("[bootstrap-founder] FOUNDER_INITIAL_PASSWORD must be set (>= 12 chars) in environment.");
    process.exit(1);
  }

  const passwordHash = hashArgon2id(initialPassword);
  const existing = await prisma.user.findUnique({ where: { email } });

  let user;
  if (!existing) {
    user = await prisma.user.create({
      data: {
        email,
        name: "Founder — Bếp Bánh Cô Tiên",
        role: "FOUNDER",
        status: "ACTIVE",
        passwordHash,
        emailVerifiedAt: new Date(),
        mustChangePassword: true,
        authAccounts: {
          create: {
            provider: "EMAIL",
            providerAccountId: email,
          },
        },
        notificationPreference: {
          create: {},
        },
      },
    });
    console.log(`[bootstrap-founder] Created Founder account (${email}) with mustChangePassword=true.`);
  } else {
    user = await prisma.user.update({
      where: { id: existing.id },
      data: {
        role: "FOUNDER",
        status: "ACTIVE",
        emailVerifiedAt: existing.emailVerifiedAt || new Date(),
        passwordHash: existing.passwordHash || passwordHash,
      },
    });
    console.log(`[bootstrap-founder] Verified existing Founder account (${email}).`);
  }

  await prisma.auditLog.create({
    data: {
      actorUserId: user.id,
      action: "FOUNDER_BOOTSTRAP",
      targetType: "User",
      targetId: user.id,
      afterJson: { email, role: "FOUNDER" },
    },
  });
}

main()
  .catch((err) => {
    console.error("[bootstrap-founder] Error:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
