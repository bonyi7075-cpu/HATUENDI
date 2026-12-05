import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from './auth.service';

export type AuthenticatedRequest = Request & {
  user?: Record<string, unknown>;
};

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = request.cookies?.[this.auth.cookieName()] as string | undefined;
    if (!token) throw new UnauthorizedException('Authentication required');

    const session = await this.auth.findSession(token);
    if (!session) throw new UnauthorizedException('Session is invalid or expired');

    request.user = session.user as unknown as Record<string, unknown>;
    return true;
  }
}
