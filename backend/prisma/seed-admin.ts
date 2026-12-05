import { PrismaClient, Role } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const firstName = process.env.BOOTSTRAP_ADMIN_FIRST_NAME?.trim();
  const lastName = process.env.BOOTSTRAP_ADMIN_LAST_NAME?.trim();

  if (!email || !password || !firstName || !lastName) {
    throw new Error(
      'Set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD, BOOTSTRAP_ADMIN_FIRST_NAME and BOOTSTRAP_ADMIN_LAST_NAME.',
    );
  }
  if (password.length < 16) {
    throw new Error('Bootstrap password must contain at least 16 characters.');
  }
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
    throw new Error('BOOTSTRAP_ADMIN_EMAIL must be a valid email address.');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new Error(
      'That email already exists. Bootstrap never promotes or overwrites an existing account.',
    );
  }

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
      firstName,
      lastName,
      role: Role.SUPER_ADMIN,
      isActive: true,
      emailVerifiedAt: new Date(),
    },
    select: { id: true, email: true, role: true },
  });

  process.stdout.write(`Created initial administrator: ${user.email} (${user.id})\\n`);
}

main()
  .catch((error: unknown) => {
    process.stderr.write(
      `Administrator bootstrap failed: ${error instanceof Error ? error.message : 'Unknown error'}\\n`,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
