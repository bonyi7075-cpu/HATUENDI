import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTicketToken, hashTicketToken, verifyTicketToken } from '../security/qr-token';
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
    const secret = this.config.get<string>('QR_SIGNING_SECRET') || '';
    const ticketId = verifyTicketToken(token, secret);
    if (!ticketId) throw new UnauthorizedException('Invalid ticket QR code');
    const tokenHash = hashTicketToken(token);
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
      await tx.auditLog.create({ data: {
        actorId: staffId,
        action: 'TICKET_CHECKED_IN',
        entityType: 'Ticket',
        entityId: ticket.id,
        metadata: { eventId: ticket.eventId, eventTitle: ticket.event.title },
      } });
      return {
        valid: true,
        ticketId: ticket.id,
        event: ticket.event.title,
        checkedInAt: new Date().toISOString(),
      };
    }, { isolationLevel: 'Serializable' });
  }

  private tokenFor(id: string) {
    const secret = this.config.get<string>('QR_SIGNING_SECRET') || '';
    return createTicketToken(id, secret);
  }
}
