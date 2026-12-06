import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly config: ConfigService) {}

  async sendVerificationEmail(email: string, token: string): Promise<void> {
    const provider = this.config.get<string>('EMAIL_PROVIDER', 'console');
    const baseUrl = this.config.get<string>('APP_BASE_URL', 'http://localhost:3000');
    const verificationUrl = new URL('/verify-email', baseUrl);
    verificationUrl.searchParams.set('token', token);

    if (provider === 'console') {
      if (this.config.get<string>('NODE_ENV') === 'production') {
        throw new InternalServerErrorException('Console email delivery is disabled in production.');
      }
      this.logger.warn(`Development verification link for ${email}: ${verificationUrl.toString()}`);
      return;
    }

    const apiKey = this.config.get<string>('RESEND_API_KEY');
    const from = this.config.get<string>('EMAIL_FROM');
    if (!apiKey || !from) {
      throw new InternalServerErrorException('Email provider is not configured.');
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: 'Verify your HATUENDI account',
        html: `<p>Welcome to HATUENDI.</p><p>Verify your email address using the link below. This link expires in 24 hours.</p><p><a href="${verificationUrl.toString()}">Verify email address</a></p>`,
        text: `Welcome to HATUENDI. Verify your email address within 24 hours: ${verificationUrl.toString()}`,
      }),
    });

    if (!response.ok) {
      this.logger.error(`Email provider returned HTTP ${response.status}.`);
      throw new InternalServerErrorException('Unable to send verification email.');
    }
  }
  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const provider = this.config.get<string>('EMAIL_PROVIDER', 'console');
    const baseUrl = this.config.get<string>('APP_BASE_URL', 'http://localhost:3000');
    const resetUrl = new URL('/reset-password', baseUrl);
    resetUrl.searchParams.set('token', token);
    if (provider === 'console') {
      if (this.config.get<string>('NODE_ENV') === 'production') throw new InternalServerErrorException('Console email delivery is disabled in production.');
      this.logger.warn(`Development password reset link for ${email}: ${resetUrl.toString()}`);
      return;
    }
    const apiKey = this.config.get<string>('RESEND_API_KEY');
    const from = this.config.get<string>('EMAIL_FROM');
    if (!apiKey || !from) throw new InternalServerErrorException('Email provider is not configured.');
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: [email], subject: 'Reset your HATUENDI password',
        html: `<p>A password reset was requested for your HATUENDI account.</p><p><a href="${resetUrl.toString()}">Reset password</a></p><p>This single-use link expires in one hour. If you did not request it, ignore this email.</p>`,
        text: `Reset your HATUENDI password within one hour: ${resetUrl.toString()}. If you did not request this, ignore this email.`,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      this.logger.error(`Password reset email provider returned HTTP ${response.status}.`);
      throw new InternalServerErrorException('Unable to send password reset email.');
    }
  }

  async sendTicketConfirmation(input: {
    email: string; firstName: string; orderReference: string; eventTitle: string;
    startsAt: Date; venueName: string; city: string;
    tickets: { ticketCode: string; ticketType: string }[];
  }): Promise<void> {
    const provider = this.config.get<string>('EMAIL_PROVIDER', 'console');
    const baseUrl = this.config.get<string>('APP_BASE_URL', 'http://localhost:3000');
    const walletUrl = new URL('/account', baseUrl).toString();
    const escapeHtml = (value: string) => {
      const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
      return value.replace(/[&<>"']/g, char => entities[char] || char);
    };
    const ticketRows = input.tickets.map(ticket => `<li><strong>${escapeHtml(ticket.ticketType)}</strong> — ${escapeHtml(ticket.ticketCode)}</li>`).join('');
    const eventDate = input.startsAt.toISOString();
    if (provider === 'console') {
      if (this.config.get<string>('NODE_ENV') === 'production') throw new InternalServerErrorException('Console email delivery is disabled in production.');
      this.logger.log(`Development ticket confirmation for ${input.email}: ${walletUrl} (order ${input.orderReference})`);
      return;
    }
    const apiKey = this.config.get<string>('RESEND_API_KEY');
    const from = this.config.get<string>('EMAIL_FROM');
    if (!apiKey || !from) throw new InternalServerErrorException('Email provider is not configured.');
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: [input.email], subject: `Your HATUENDI tickets for ${input.eventTitle}`,
        html: `<p>Hello ${escapeHtml(input.firstName)},</p><p>Your payment is confirmed. Your order reference is <strong>${escapeHtml(input.orderReference)}</strong>.</p><h2>${escapeHtml(input.eventTitle)}</h2><p>${escapeHtml(eventDate)} · ${escapeHtml(input.venueName)}, ${escapeHtml(input.city)}</p><ul>${ticketRows}</ul><p>Keep your tickets safe and open your HATUENDI wallet to view gate details: <a href="${escapeHtml(walletUrl)}">Open ticket wallet</a>.</p>`,
        text: `Hello ${input.firstName}. Payment confirmed for order ${input.orderReference}. Event: ${input.eventTitle}. Starts: ${eventDate}. Venue: ${input.venueName}, ${input.city}. Tickets: ${input.tickets.map(t => `${t.ticketType}: ${t.ticketCode}`).join('; ')}. Ticket wallet: ${walletUrl}`,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      this.logger.error(`Ticket confirmation email provider returned HTTP ${response.status}.`);
      throw new InternalServerErrorException('Unable to send ticket confirmation email.');
    }
  }

}
