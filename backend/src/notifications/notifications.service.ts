import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { PrismaService } from '../database/prisma.service';
import { createTicketToken } from '../security/qr-token';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly ses: SESv2Client;

  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {
    this.ses = new SESv2Client({ region: config.get<string>('AWS_REGION') || 'af-south-1' });
  }

  async sendAccountAction(email: string, firstName: string, subject: string, link: string, action: string): Promise<void> {
    const from = this.config.get<string>('SES_FROM_EMAIL');
    if (!from) {
      this.logger.warn('Account email skipped: SES_FROM_EMAIL is not configured');
      return;
    }
    try {
      await this.ses.send(new SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: [email] },
        Content: { Simple: {
          Subject: { Data: subject, Charset: 'UTF-8' },
          Body: { Text: { Data: `Hello ${firstName},\\n\\n${action}:\\n${link}\\n\\nIf you did not request this, you can ignore this email.\\n\\nHATUENDI`, Charset: 'UTF-8' } },
        } },
      }));
    } catch (error) {
      this.logger.error('Account email delivery failed: ' + (error instanceof Error ? error.message : 'unknown error'));
    }
  }

  async sendTicketConfirmation(orderId: string): Promise<void> {
    const from = this.config.get<string>('SES_FROM_EMAIL');
    const secret = this.config.get<string>('QR_SIGNING_SECRET') || '';
    if (!from || secret.length < 32) {
      this.logger.warn('Ticket email skipped: SES_FROM_EMAIL or QR_SIGNING_SECRET is not configured');
      return;
    }

    try {
      const order = await this.prisma.order.findUnique({
        where: { id: orderId },
        include: {
          customer: { select: { email: true, firstName: true } },
          tickets: { include: { event: { include: { venue: true } } }, orderBy: { issuedAt: 'asc' } },
        },
      });
      if (!order || order.tickets.length === 0) return;

      const origin = (this.config.get<string>('WEB_ORIGINS') || '').split(',')[0].trim();
      const ticketLines = order.tickets.map((ticket, index) => [
        'Ticket ' + (index + 1) + ': ' + ticket.event.title,
        'Venue: ' + ticket.event.venue.name + ', ' + ticket.event.venue.city,
        'Date: ' + ticket.event.startsAt.toISOString(),
        'Ticket code: ' + createTicketToken(ticket.id, secret),
        '',
      ].join('\n'));
      const body = [
        'Hello ' + order.customer.firstName + ',',
        '',
        'Your HATUENDI payment has been verified. Your tickets are ready.',
        'Order: ' + order.orderNumber,
        'Amount: ' + (order.totalMinor / 100).toFixed(2) + ' ' + order.currency,
        '',
        ...ticketLines,
        'Keep each ticket code private. Each ticket can be used for one entry only.',
        origin ? 'Your account and tickets: ' + origin + '/account' : '',
        '',
        'See you there,',
        'HATUENDI',
      ].filter(Boolean).join('\n');

      await this.ses.send(new SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: [order.customer.email] },
        Content: {
          Simple: {
            Subject: { Data: 'Your HATUENDI tickets', Charset: 'UTF-8' },
            Body: { Text: { Data: body, Charset: 'UTF-8' } },
          },
        },
      }));
    } catch (error) {
      this.logger.error('Ticket email delivery failed for order ' + orderId + ': ' +
        (error instanceof Error ? error.message : 'unknown error'));
    }
  }
}
