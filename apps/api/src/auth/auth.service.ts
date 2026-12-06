import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from './email.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

interface RequestMetadata {
  ipAddress?: string;
  userAgent?: string;
}

export interface TokenPair {
  tokenType: 'Bearer';
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: { id: string; email: string; firstName: string; lastName: string };
}

@Injectable()
export class AuthService {
  private readonly accessTokenTtl = 900;
  private readonly refreshTokenTtlMs = 30 * 24 * 60 * 60 * 1000;
  private readonly verificationTokenTtlMs = 24 * 60 * 60 * 1000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly email: EmailService,
  ) {}

  async register(dto: RegisterDto): Promise<{ message: string }> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) throw new ConflictException('An account with this email already exists.');

    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    const rawToken = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + this.verificationTokenTtlMs);

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          status: UserStatus.PENDING_VERIFICATION,
        },
      });
      await tx.emailVerificationToken.create({
        data: { userId: created.id, tokenHash, expiresAt },
      });
      return created;
    });

    await this.email.sendVerificationEmail(user.email, rawToken);
    return { message: 'Account created. Check your email to verify your HATUENDI account.' };
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    const tokenHash = this.hashToken(token);
    const now = new Date();
    const verification = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
    });

    if (!verification || verification.consumedAt || verification.expiresAt <= now) {
      throw new BadRequestException('Verification link is invalid or has expired.');
    }

    await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.emailVerificationToken.updateMany({
        where: { id: verification.id, consumedAt: null, expiresAt: { gt: now } },
        data: { consumedAt: now },
      });
      if (claimed.count !== 1) {
        throw new BadRequestException('Verification link is invalid or has expired.');
      }

      const activated = await tx.user.updateMany({
        where: {
          id: verification.userId,
          status: UserStatus.PENDING_VERIFICATION,
          emailVerifiedAt: null,
        },
        data: { emailVerifiedAt: now, status: UserStatus.ACTIVE },
      });
      if (activated.count !== 1) {
        throw new BadRequestException('This account cannot be activated with this link.');
      }

      await tx.emailVerificationToken.updateMany({
        where: { userId: verification.userId, id: { not: verification.id }, consumedAt: null },
        data: { consumedAt: now },
      });
    });

    return { message: 'Email verified. You can now sign in to HATUENDI.' };
  }

  async resendVerification(emailInput: string): Promise<{ message: string }> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    const message = 'If the account requires verification, a new email will be sent.';

    if (!user || user.emailVerifiedAt || user.status !== UserStatus.PENDING_VERIFICATION) {
      return { message };
    }

    const rawToken = randomBytes(32).toString('base64url');
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.updateMany({
        where: { userId: user.id, consumedAt: null },
        data: { consumedAt: now },
      });
      await tx.emailVerificationToken.create({
        data: {
          userId: user.id,
          tokenHash: this.hashToken(rawToken),
          expiresAt: new Date(now.getTime() + this.verificationTokenTtlMs),
        },
      });
    });
    await this.email.sendVerificationEmail(user.email, rawToken);
    return { message };
  }


  async requestPasswordReset(emailInput: string): Promise<{ message: string }> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    const message = 'If an active account exists for this email, a password reset link will be sent.';
    if (!user || user.status !== UserStatus.ACTIVE || !user.emailVerifiedAt) return { message };

    const rawToken = randomBytes(32).toString('base64url');
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { userId: user.id, consumedAt: null },
        data: { consumedAt: now },
      });
      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: this.hashToken(rawToken),
          expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
        },
      });
      await tx.auditEvent.create({
        data: { actorUserId: user.id, action: 'PASSWORD_RESET_REQUESTED', entityType: 'User', entityId: user.id },
      });
    });
    await this.email.sendPasswordResetEmail(user.email, rawToken);
    return { message };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const now = new Date();
    const tokenHash = this.hashToken(token);
    const reset = await this.prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!reset || reset.consumedAt || reset.expiresAt <= now) {
      throw new BadRequestException('Password reset link is invalid or has expired.');
    }
    const passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });
    await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: reset.id, consumedAt: null, expiresAt: { gt: now } },
        data: { consumedAt: now },
      });
      if (claimed.count !== 1) throw new BadRequestException('Password reset link is invalid or has expired.');
      const changed = await tx.user.updateMany({
        where: { id: reset.userId, status: UserStatus.ACTIVE, emailVerifiedAt: { not: null } },
        data: { passwordHash },
      });
      if (changed.count !== 1) throw new BadRequestException('This account cannot reset its password.');
      await tx.passwordResetToken.updateMany({
        where: { userId: reset.userId, id: { not: reset.id }, consumedAt: null },
        data: { consumedAt: now },
      });
      await tx.authSession.updateMany({
        where: { userId: reset.userId, revokedAt: null },
        data: { revokedAt: now },
      });
      await tx.auditEvent.create({
        data: { actorUserId: reset.userId, action: 'PASSWORD_RESET_COMPLETED', entityType: 'User', entityId: reset.userId },
      });
    });
    return { message: 'Password updated. Sign in again with your new password.' };
  }

  async login(dto: LoginDto, metadata: RequestMetadata = {}): Promise<TokenPair> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('Email or password is incorrect.');

    const passwordValid = await argon2.verify(user.passwordHash, dto.password).catch(() => false);
    if (!passwordValid) throw new UnauthorizedException('Email or password is incorrect.');
    if (user.status === UserStatus.SUSPENDED) throw new ForbiddenException('This account is unavailable.');
    if (!user.emailVerifiedAt || user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Verify your email address before signing in.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    return this.createSession(user, metadata);
  }

  async refresh(rawToken: string, metadata: RequestMetadata = {}): Promise<TokenPair> {
    const tokenHash = this.hashToken(rawToken);
    const existing = await this.prisma.authSession.findUnique({
      where: { refreshTokenHash: tokenHash },
      include: { user: true },
    });
    const now = new Date();

    if (!existing || existing.expiresAt <= now || existing.user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Refresh token is invalid or expired.');
    }

    if (existing.revokedAt) {
      if (existing.replacedBySessionId) {
        await this.prisma.authSession.updateMany({
          where: { userId: existing.userId, revokedAt: null },
          data: { revokedAt: now },
        });
      }
      throw new UnauthorizedException('Refresh token has already been used.');
    }

    const nextRawToken = randomBytes(32).toString('base64url');
    const nextHash = this.hashToken(nextRawToken);
    const nextExpiresAt = new Date(now.getTime() + this.refreshTokenTtlMs);

    await this.prisma.$transaction(async (tx) => {
      const nextSession = await tx.authSession.create({
        data: {
          userId: existing.userId,
          refreshTokenHash: nextHash,
          expiresAt: nextExpiresAt,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
        },
      });
      const claimed = await tx.authSession.updateMany({
        where: { id: existing.id, revokedAt: null, expiresAt: { gt: now } },
        data: { revokedAt: now, replacedBySessionId: nextSession.id },
      });
      if (claimed.count !== 1) {
        throw new UnauthorizedException('Refresh token has already been used.');
      }
    });

    return this.createTokenPair(existing.user, nextRawToken);
  }

  async logout(rawToken: string): Promise<{ message: string }> {
    await this.prisma.authSession.updateMany({
      where: { refreshTokenHash: this.hashToken(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { message: 'Signed out.' };
  }

  async getProfile(userId: string): Promise<Pick<User, 'id' | 'email' | 'firstName' | 'lastName' | 'status' | 'createdAt'>> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, firstName: true, lastName: true, status: true, createdAt: true },
    });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Account is unavailable.');
    }
    return user;
  }

  private async createSession(user: User, metadata: RequestMetadata): Promise<TokenPair> {
    const rawToken = randomBytes(32).toString('base64url');
    await this.prisma.authSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: this.hashToken(rawToken),
        expiresAt: new Date(Date.now() + this.refreshTokenTtlMs),
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      },
    });
    return this.createTokenPair(user, rawToken);
  }

  private async createTokenPair(user: User, refreshToken: string): Promise<TokenPair> {
    const accessToken = await this.jwt.signAsync({ sub: user.id });
    return {
      tokenType: 'Bearer',
      accessToken,
      refreshToken,
      expiresIn: this.accessTokenTtl,
      user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName },
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
