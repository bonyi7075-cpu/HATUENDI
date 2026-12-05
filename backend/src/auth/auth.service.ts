import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AccountTokenPurpose, Role, User } from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const SESSION_COOKIE = 'hatuendi_session';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly notifications: NotificationsService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private sessionLifetimeMs(): number {
    const hours = Number(this.config.get<string>('SESSION_TTL_HOURS') ?? '12');
    return Math.max(1, Math.min(hours, 24 * 14)) * 60 * 60 * 1000;
  }

  private webOrigin(): string {
    return (this.config.get<string>('WEB_ORIGINS') || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '');
  }

  private async issueAccountToken(userId: string, purpose: AccountTokenPurpose, lifetimeMs: number): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    await this.prisma.$transaction(async tx => {
      await tx.accountToken.updateMany({
        where: { userId, purpose, consumedAt: null },
        data: { consumedAt: new Date() },
      });
      await tx.accountToken.create({
        data: { userId, purpose, tokenHash: this.hashToken(token), expiresAt: new Date(Date.now() + lifetimeMs) },
      });
    });
    return token;
  }

  async register(dto: RegisterDto): Promise<{ user: Omit<User, 'passwordHash'>; verificationRequired: true }> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('An account with this email already exists');

    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash: await argon2.hash(dto.password, { type: argon2.argon2id }),
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        phone: dto.phone?.trim(),
        role: Role.CUSTOMER,
      },
    });
    const token = await this.issueAccountToken(user.id, AccountTokenPurpose.EMAIL_VERIFICATION, 24 * 60 * 60 * 1000);
    await this.notifications.sendAccountAction(
      user.email, user.firstName, 'Verify your HATUENDI email',
      this.webOrigin() + '/account?verify=' + encodeURIComponent(token),
      'Verify your email address within 24 hours',
    );
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return { user: safeUser, verificationRequired: true };
  }

  async login(dto: LoginDto): Promise<{ user: Omit<User, 'passwordHash'>; token: string }> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive || !(await argon2.verify(user.passwordHash, dto.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.emailVerifiedAt) {
      throw new UnauthorizedException('Please verify your email address before signing in');
    }
    const token = await this.createSession(user.id);
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return { user: safeUser, token };
  }

  async verifyEmail(token: string): Promise<{ success: true }> {
    const record = await this.prisma.accountToken.findUnique({ where: { tokenHash: this.hashToken(token) } });
    if (!record || record.purpose !== AccountTokenPurpose.EMAIL_VERIFICATION || record.consumedAt || record.expiresAt <= new Date()) {
      throw new BadRequestException('This verification link is invalid or expired');
    }
    await this.prisma.$transaction(async tx => {
      const consumed = await tx.accountToken.updateMany({
        where: { id: record.id, consumedAt: null, expiresAt: { gt: new Date() } },
        data: { consumedAt: new Date() },
      });
      if (consumed.count !== 1) throw new BadRequestException('This verification link has already been used');
      await tx.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } });
      await tx.accountToken.updateMany({
        where: { userId: record.userId, purpose: AccountTokenPurpose.EMAIL_VERIFICATION, consumedAt: null },
        data: { consumedAt: new Date() },
      });
    });
    return { success: true };
  }

  async resendVerification(emailInput: string): Promise<{ success: true }> {
    const user = await this.prisma.user.findUnique({ where: { email: emailInput.trim().toLowerCase() } });
    if (user && user.isActive && !user.emailVerifiedAt) {
      const token = await this.issueAccountToken(user.id, AccountTokenPurpose.EMAIL_VERIFICATION, 24 * 60 * 60 * 1000);
      await this.notifications.sendAccountAction(
        user.email, user.firstName, 'Verify your HATUENDI email',
        this.webOrigin() + '/account?verify=' + encodeURIComponent(token),
        'Verify your email address within 24 hours',
      );
    }
    return { success: true };
  }

  async requestPasswordReset(emailInput: string): Promise<{ success: true }> {
    const user = await this.prisma.user.findUnique({ where: { email: emailInput.trim().toLowerCase() } });
    if (user && user.isActive) {
      const token = await this.issueAccountToken(user.id, AccountTokenPurpose.PASSWORD_RESET, 30 * 60 * 1000);
      await this.notifications.sendAccountAction(
        user.email, user.firstName, 'Reset your HATUENDI password',
        this.webOrigin() + '/account?reset=' + encodeURIComponent(token),
        'Reset your password within 30 minutes',
      );
    }
    return { success: true };
  }

  async resetPassword(token: string, password: string): Promise<{ success: true }> {
    const record = await this.prisma.accountToken.findUnique({ where: { tokenHash: this.hashToken(token) } });
    if (!record || record.purpose !== AccountTokenPurpose.PASSWORD_RESET || record.consumedAt || record.expiresAt <= new Date()) {
      throw new BadRequestException('This password reset link is invalid or expired');
    }
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    await this.prisma.$transaction(async tx => {
      const consumed = await tx.accountToken.updateMany({
        where: { id: record.id, consumedAt: null, expiresAt: { gt: new Date() } },
        data: { consumedAt: new Date() },
      });
      if (consumed.count !== 1) throw new BadRequestException('This password reset link has already been used');
      await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
      await tx.session.deleteMany({ where: { userId: record.userId } });
      await tx.accountToken.updateMany({
        where: { userId: record.userId, purpose: AccountTokenPurpose.PASSWORD_RESET, consumedAt: null },
        data: { consumedAt: new Date() },
      });
    });
    return { success: true };
  }

  private async createSession(userId: string): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    await this.prisma.session.create({
      data: {
        userId,
        tokenHash: this.hashToken(token),
        expiresAt: new Date(Date.now() + this.sessionLifetimeMs()),
      },
    });
    return token;
  }

  async findSession(token: string): Promise<{ user: Omit<User, 'passwordHash'>; sessionId: string } | null> {
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: this.hashToken(token) },
      include: { user: true },
    });
    if (!session || session.expiresAt <= new Date() || !session.user.isActive || !session.user.emailVerifiedAt) {
      if (session) await this.prisma.session.delete({ where: { id: session.id } });
      return null;
    }
    const { passwordHash: _passwordHash, ...user } = session.user;
    return { user, sessionId: session.id };
  }

  async logout(token: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { tokenHash: this.hashToken(token) } });
  }

  cookieName(): string { return SESSION_COOKIE; }

  cookieOptions() {
    return {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'lax' as const,
      path: '/',
      maxAge: this.sessionLifetimeMs(),
    };
  }
}
