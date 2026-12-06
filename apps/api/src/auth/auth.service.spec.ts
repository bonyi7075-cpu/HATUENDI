import { createHash } from 'node:crypto';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';

describe('AuthService password recovery', () => {
  const token = 'a'.repeat(43);
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const prisma: any = {
    user: { findUnique: jest.fn() },
    passwordResetToken: { findUnique: jest.fn() },
    $transaction: jest.fn(),
  };
  const jwt: any = { signAsync: jest.fn() };
  const email: any = { sendPasswordResetEmail: jest.fn() };
  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(prisma, jwt, email);
  });

  it('returns the same response without sending email for an unknown account', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    const result = await service.requestPasswordReset('unknown@example.com');
    expect(result.message).toContain('If an active account exists');
    expect(email.sendPasswordResetEmail).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('hashes reset tokens and emails only active verified accounts', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'user_1', email: 'person@example.com', status: 'ACTIVE', emailVerifiedAt: new Date(),
    });
    prisma.$transaction.mockImplementation(async (callback: (tx: any) => Promise<void>) => callback({
      passwordResetToken: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        create: jest.fn().mockImplementation(({ data }) => {
          expect(data.tokenHash).not.toBe(token);
          expect(data.tokenHash).toMatch(/^[a-f0-9]{64}$/);
          expect(data.expiresAt.getTime()).toBeGreaterThan(Date.now());
          return {};
        }),
      },
      auditEvent: { create: jest.fn().mockResolvedValue({}) },
    }));
    await service.requestPasswordReset(' Person@Example.com ');
    expect(email.sendPasswordResetEmail).toHaveBeenCalledWith('person@example.com', expect.any(String));
  });

  it('atomically consumes a reset token, changes password and revokes sessions', async () => {
    prisma.passwordResetToken.findUnique.mockResolvedValue({
      id: 'reset_1', userId: 'user_1', tokenHash, consumedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    const tokenUpdate = jest.fn().mockResolvedValue({ count: 1 });
    const userUpdate = jest.fn().mockResolvedValue({ count: 1 });
    const sessionUpdate = jest.fn().mockResolvedValue({ count: 2 });
    const tx = {
      passwordResetToken: { updateMany: tokenUpdate },
      user: { updateMany: userUpdate },
      authSession: { updateMany: sessionUpdate },
      auditEvent: { create: jest.fn().mockResolvedValue({}) },
    };
    prisma.$transaction.mockImplementation(async (callback: (value: any) => Promise<void>) => callback(tx));

    const result = await service.resetPassword(token, 'a-strong-new-password');
    expect(result.message).toContain('Sign in again');
    expect(tokenUpdate).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 'reset_1', consumedAt: null }),
    }));
    const userData = userUpdate.mock.calls[0][0].data;
    expect(await argon2.verify(userData.passwordHash, 'a-strong-new-password')).toBe(true);
    expect(sessionUpdate).toHaveBeenCalledWith({
      where: { userId: 'user_1', revokedAt: null }, data: { revokedAt: expect.any(Date) },
    });
  });

  it('rejects expired or already consumed reset tokens', async () => {
    prisma.passwordResetToken.findUnique.mockResolvedValue({
      id: 'reset_1', userId: 'user_1', tokenHash, consumedAt: new Date(),
      expiresAt: new Date(Date.now() - 1000),
    });
    await expect(service.resetPassword(token, 'a-strong-new-password')).rejects.toThrow('invalid or has expired');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
