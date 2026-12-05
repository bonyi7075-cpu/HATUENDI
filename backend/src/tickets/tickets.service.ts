import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {}

  async mine(customerId: string) {
    const tickets = await this.prisma.ticket.findMany({
      where: { order: { customerId } },
      include: { event: { include: { venue: true } }, order: { select: { orderNumber: true } } },
      orderBy: { issuedAt: 'desc' },
    });
    return tickets.map(ticket => ({
      id: ticket.id,
      status: ticket.status,
      issuedAt: ticket.issuedAt,
      event: ticket.event,
      orderNumber: ticket.order.orderNumber,
      qrToken: this.tokenFor(ticket.id),
    }));
  }

  async checkIn(token: string, staffId: string) {
    const [ticketId, signature] = token.split('.');
    if (!ticketId || !signature || !this.safeEqual(signature, this.signature(ticketId))) {
      throw new UnauthorizedException('Invalid ticket QR code');
    }
    const tokenHash = createHash('sha256').update(token).digest('hex');
    return this.prisma.$transaction(async tx => {
      const ticket = await tx.ticket.findUnique({
        where: { tokenHash },
        include: { event: true },
      });
      if (!ticket) throw new NotFoundException('Ticket not found');
      if (ticket.status !== 'VALID') throw new ConflictException('Ticket has already been used or is no longer valid');
      if (ticket.event.status === 'CANCELLED') throw new ConflictException('This event has been cancelled');

      const updated = await tx.ticket.updateMany({
        where: { id: ticket.id, status: 'VALID' },
        data: { status: 'USED', usedAt: new Date() },
      });
      if (updated.count !== 1) throw new ConflictException('Ticket has already been checked in');

      await tx.checkIn.create({ data: { ticketId: ticket.id, eventId: ticket.eventId, staffId } });
      return {
        valid: true,
        ticketId: ticket.id,
        event: ticket.event.title,
        checkedInAt: new Date().toISOString(),
      };
    }, { isolationLevel: 'Serializable' });
  }

  private tokenFor(id: string) {
    return id + '.' + this.signature(id);
  }
  private signature(id: string) {
    const secret = this.config.get<string>('QR_SIGNING_SECRET');
    if (!secret || secret.length < 32) throw new Error('QR_SIGNING_SECRET must contain at least 32 characters');
    return createHmac('sha256', secret).update(id).digest('hex');
  }
  private safeEqual(a: string, b: string) {
    const left = Buffer.from(a); const right = Buffer.from(b);
    return left.length === right.length && timingSafeEqual(left, right);
  }
}
