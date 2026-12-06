import { ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { EventStatus, OrderStatus, PaymentStatus, RefundStatus, TicketStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PesapalClient } from './pesapal.client';
import { CreateOrderDto } from './dto/create-order.dto';
import { LedgerService } from '../finance/ledger.service';
import { EmailService } from '../auth/email.service';

@Injectable()
export class PaymentsService implements OnModuleInit, OnModuleDestroy {
  private cleanupTimer?: NodeJS.Timeout;
  private readonly logger = new Logger(PaymentsService.name);
  constructor(private readonly prisma: PrismaService, private readonly pesapal: PesapalClient, private readonly config: ConfigService, private readonly ledger: LedgerService, private readonly email: EmailService) {}

  onModuleInit() {
    this.cleanupTimer = setInterval(() => { void this.expireStaleOrders().catch(() => undefined); }, 60_000);
    this.cleanupTimer.unref();
  }
  onModuleDestroy() { if (this.cleanupTimer) clearInterval(this.cleanupTimer); }

  async createOrder(userId: string, dto: CreateOrderDto) {
    await this.expireStaleOrders();
    if (new Set(dto.items.map(item => item.ticketTypeId)).size !== dto.items.length) throw new ConflictException('Each ticket category may appear only once in an order.');
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.status !== 'ACTIVE') throw new ForbiddenException('An active verified account is required to buy tickets.');
    const eventId = await this.resolveSingleEvent(dto.items.map(i => i.ticketTypeId));
    const event = await this.prisma.event.findUnique({ where: { id: eventId }, include: { organisation: true } });
    if (!event || event.status !== EventStatus.PUBLISHED || event.startsAt <= new Date()) {
      throw new ConflictException('This event is not currently available for ticket sales.');
    }

    const reference = `HT-${randomBytes(12).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(Date.now() + 15 * 60_000);
    const order = await this.prisma.$transaction(async tx => {
      let totalMinor = 0;
      let commissionMinor = 0;
      const lines: Array<{ ticketTypeId: string; quantity: number; unitPriceMinor: number; lineTotalMinor: number }> = [];
      for (const item of dto.items) {
        const type = await tx.ticketType.findFirst({ where: { id: item.ticketTypeId, eventId, isActive: true } });
        if (!type) throw new NotFoundException('A selected ticket category is unavailable.');
        const now = new Date();
        if ((type.salesStartAt && type.salesStartAt > now) || (type.salesEndAt && type.salesEndAt <= now)) {
          throw new ConflictException(`Ticket sales are not open for ${type.name}.`);
        }
        if (item.quantity > type.maxPerOrder) throw new ConflictException(`Maximum ${type.maxPerOrder} tickets per order for ${type.name}.`);
        const reserved = await tx.ticketType.updateMany({
          where: { id: type.id, eventId, isActive: true, soldQuantity: { lte: type.quantity - item.quantity } },
          data: { soldQuantity: { increment: item.quantity } },
        });
        if (reserved.count !== 1) throw new ConflictException(`Not enough ${type.name} tickets remain.`);
        const lineTotal = type.priceMinor * item.quantity;
        totalMinor += lineTotal;
        commissionMinor += Math.round(type.priceMinor * 0.10) * item.quantity;
        lines.push({ ticketTypeId: type.id, quantity: item.quantity, unitPriceMinor: type.priceMinor, lineTotalMinor: lineTotal });
      }
      const created = await tx.ticketOrder.create({
        data: {
          reference, buyerUserId: userId, eventId, currency: event.currency,
          totalMinor, commissionMinor, organiserNetMinor: totalMinor - commissionMinor,
          commissionBps: 1000, expiresAt,
          items: { create: lines },
          payments: { create: { provider: 'PESAPAL', amountMinor: totalMinor, currency: event.currency, providerReference: reference } },
        },
      });
      return { id: created.id, reference, totalMinor, currency: event.currency, event: { title: event.title } };
    });

    
    if (order.totalMinor <= 0) { await this.releaseOrder(order.id, PaymentStatus.FAILED, 'ZERO_VALUE_ORDER'); throw new ConflictException('Paid checkout requires a positive order total.'); }
    const ipnId = this.config.get<string>('PESAPAL_IPN_ID');
    const publicApi = this.config.get<string>('PUBLIC_API_URL');
    if (!ipnId || !publicApi) {
      await this.releaseOrder(order.id, PaymentStatus.FAILED, 'PAYMENT_PROVIDER_NOT_CONFIGURED');
      throw new ServiceUnavailableException('Pesapal IPN ID and PUBLIC_API_URL must be configured before checkout can be enabled.');
    }
    try {
      const checkout = await this.pesapal.submitOrder({
        reference: order.reference, currency: order.currency, amountMinor: order.totalMinor,
        description: `HATUENDI tickets: ${order.event.title}`,
        callbackUrl: `${publicApi.replace(/\/$/, '')}/api/v1/payments/pesapal/callback`,
        email: user.email, phone: user.phone, firstName: user.firstName, lastName: user.lastName,
        ipnId, countryCode: 'KE',
      });
      await this.prisma.payment.update({ where: { providerReference: order.reference }, data: {
        externalTrackingId: checkout.trackingId, status: PaymentStatus.PENDING, providerStatus: 'CHECKOUT_CREATED',
      }});
      return { orderReference: order.reference, amountMinor: order.totalMinor, currency: order.currency, expiresAt, checkoutUrl: checkout.redirectUrl };
    } catch (error) {
      await this.releaseOrder(order.id, PaymentStatus.FAILED, 'CHECKOUT_INITIATION_FAILED');
      throw error;
    }
  }

  async getOrder(userId: string, reference: string) {
    const order = await this.prisma.ticketOrder.findUnique({
      where: { reference },
      include: { items: { include: { ticketType: { select: { name: true } } } },
        payments: { select: { status: true, providerStatus: true } }, refundRequest: true,
        tickets: { select: { id: true, ticketCode: true, status: true, issuedAt: true } },
        event: { select: { title: true, slug: true, startsAt: true, venue: { select: { name: true, city: true } } } } },
    });
    if (!order || order.buyerUserId !== userId) throw new NotFoundException('Order not found.');
    return order;
  }

  async reconcilePesapal(trackingId: string, merchantReference: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { providerReference: merchantReference },
      include: { order: { include: { items: true, event: true } } },
    });
    if (!payment || payment.externalTrackingId !== trackingId) throw new NotFoundException('Payment reference not found.');
    const status = await this.pesapal.getStatus(trackingId);
    if (status.merchant_reference !== payment.providerReference) throw new ConflictException('Payment merchant reference mismatch.');
    if (status.status_code === undefined) throw new ServiceUnavailableException('Pesapal returned an unrecognised transaction status.');
    if (status.status_code === 0) { await this.releaseOrder(payment.orderId, PaymentStatus.FAILED, 'PROVIDER_MARKED_INVALID'); return { status: 'FAILED', reference: merchantReference }; }
    if (status.status_code === 1) {
      const paidMinor = Math.round(Number(status.amount) * 100);
      if (status.currency !== payment.currency || paidMinor !== payment.amountMinor) {
        throw new ConflictException('Verified provider amount or currency does not match the order.');
      }
      await this.markPaid(payment.id, status.confirmation_code, status.payment_method, status.payment_status_description);
      return { status: 'COMPLETED', reference: merchantReference };
    }
    if (status.status_code === 2 || status.status_code === 3) {
      if (status.status_code === 3) {
        await this.reversePayment(payment.id, status.payment_status_description || 'PAYMENT_REVERSED');
      } else {
        const refund = await this.prisma.refundRequest.findUnique({ where: { paymentId: payment.id } });
        if (refund && refund.status === RefundStatus.PROCESSING) {
          await this.prisma.refundRequest.update({ where: { id: refund.id }, data: { status: RefundStatus.FAILED, providerStatus: status.payment_status_description || 'PROVIDER_REFUND_FAILED' } });
        } else {
          await this.releaseOrder(payment.orderId, PaymentStatus.FAILED, status.payment_status_description || 'PAYMENT_FAILED');
        }
      }
      return { status: status.status_code === 3 ? 'REVERSED' : 'FAILED', reference: merchantReference };
    }
    return { status: 'PENDING', reference: merchantReference };
  }

  async expireStaleOrders() {
    const stale = await this.prisma.ticketOrder.findMany({
      where: { status: OrderStatus.PENDING_PAYMENT, expiresAt: { lte: new Date() } },
      select: { id: true }, take: 100,
    });
    for (const item of stale) {
      await this.prisma.$transaction(async tx => {
        const claimed = await tx.ticketOrder.updateMany({
          where: { id: item.id, status: OrderStatus.PENDING_PAYMENT, expiresAt: { lte: new Date() } },
          data: { status: OrderStatus.EXPIRED },
        });
        if (claimed.count !== 1) return false;
        const lines = await tx.ticketOrderItem.findMany({ where: { orderId: item.id } });
        for (const line of lines) await tx.ticketType.update({
          where: { id: line.ticketTypeId }, data: { soldQuantity: { decrement: line.quantity } },
        });
        await tx.payment.updateMany({ where: { orderId: item.id, status: { in: [PaymentStatus.INITIATED, PaymentStatus.PENDING] } }, data: { status: PaymentStatus.FAILED, providerStatus: 'ORDER_EXPIRED' } });
      });
    }
    return stale.length;
  }

  async myTickets(userId: string) {
    const secret = this.config.get<string>('TICKET_QR_SECRET');
    if (!secret || secret.length < 32) throw new ServiceUnavailableException('Ticket QR signing secret is not configured.');
    const tickets = await this.prisma.ticket.findMany({
      where: { order: { buyerUserId: userId }, status: { in: [TicketStatus.VALID, TicketStatus.USED] } },
      include: { event: { select: { title: true, startsAt: true, venue: { select: { name: true, city: true } } } },
        ticketType: { select: { name: true } } },
      orderBy: { issuedAt: 'desc' },
    });
    return tickets.map(ticket => ({
      id: ticket.id, ticketCode: ticket.ticketCode, status: ticket.status, issuedAt: ticket.issuedAt,
      event: ticket.event, ticketType: ticket.ticketType, qrToken: this.signTicket(ticket.id, secret),
    }));
  }

  async listGateEvents(userId: string) {
    const assignments = await this.prisma.eventStaffAssignment.findMany({
      where: { userId, role: 'GATE_STAFF', status: 'ACTIVE' },
      include: { event: { select: { id: true, title: true, slug: true, status: true, startsAt: true, endsAt: true, venue: { select: { name: true, city: true } } } } },
      orderBy: { event: { startsAt: 'asc' } },
    });
    return assignments.map(assignment => assignment.event);
  }

  async scanTicket(userId: string, eventId: string, token: string) {
    const secret = this.config.get<string>('TICKET_QR_SECRET');
    if (!secret || secret.length < 32) throw new ServiceUnavailableException('Ticket QR signing secret is not configured.');
    const [id, signature] = token.split('.');
    if (!id || !signature || !this.verifyTicketSignature(id, signature, secret)) throw new ForbiddenException('Invalid ticket QR code.');
    const ticket = await this.prisma.ticket.findUnique({ where: { id }, include: { event: true } });
    if (!ticket || ticket.eventId !== eventId) throw new NotFoundException('Ticket is not valid for this event.');
    const membership = await this.prisma.membership.findFirst({
      where: { userId, organisationId: ticket.event.organisationId, isActive: true, role: { in: ['OWNER', 'ADMIN'] } },
    });
    const gateAssignment = await this.prisma.eventStaffAssignment.findFirst({
      where: { eventId, userId, role: 'GATE_STAFF', status: 'ACTIVE' },
    });
    if (!membership && !gateAssignment) throw new ForbiddenException('Assigned gate staff access required.');
    const result = await this.prisma.ticket.updateMany({
      where: { id, eventId, status: TicketStatus.VALID },
      data: { status: TicketStatus.USED, usedAt: new Date(), usedByUserId: userId },
    });
    if (result.count !== 1) return { accepted: false, reason: ticket.status === TicketStatus.USED ? 'ALREADY_SCANNED' : 'NOT_VALID', ticketCode: ticket.ticketCode };
    await this.prisma.auditEvent.create({ data: { actorUserId: userId, action: 'TICKET_SCANNED', entityType: 'Ticket', entityId: id } });
    return { accepted: true, ticketCode: ticket.ticketCode };
  }

  private async resolveSingleEvent(ticketTypeIds: string[]) {
    const types = await this.prisma.ticketType.findMany({ where: { id: { in: ticketTypeIds } }, select: { eventId: true } });
    if (types.length !== ticketTypeIds.length) throw new NotFoundException('A selected ticket category was not found.');
    const eventIds = new Set(types.map(t => t.eventId));
    if (eventIds.size !== 1) throw new ConflictException('An order can only contain tickets for one event.');
    return [...eventIds][0];
  }

  private async markPaid(paymentId: string, confirmationCode?: string, paymentMethod?: string, providerStatus?: string) {
    const issued = await this.prisma.$transaction(async tx => {
      const payment = await tx.payment.findUnique({ where: { id: paymentId }, include: { order: { include: { items: true, event: true } } } });
      if (!payment) throw new NotFoundException('Payment not found.');
      const claimed = await tx.payment.updateMany({
        where: { id: paymentId, OR: [ { status: { in: [PaymentStatus.INITIATED, PaymentStatus.PENDING] } }, { status: PaymentStatus.FAILED, providerStatus: 'ORDER_EXPIRED' } ] },
        data: { status: PaymentStatus.SUCCEEDED, confirmationCode: confirmationCode || null, paymentMethod: paymentMethod || null, providerStatus: providerStatus || 'COMPLETED' },
      });
      if (claimed.count !== 1) return;
      const now = new Date();
      const orderUpdate = await tx.ticketOrder.updateMany({
        where: { id: payment.orderId, status: OrderStatus.PENDING_PAYMENT, expiresAt: { gt: now } },
        data: { status: OrderStatus.PAID, paidAt: now },
      });
      if (orderUpdate.count !== 1) {
        const lateOrder = await tx.ticketOrder.findUnique({ where: { id: payment.orderId }, include: { event: true } });
        const marked = await tx.ticketOrder.updateMany({
          where: { id: payment.orderId, status: { in: [OrderStatus.EXPIRED, OrderStatus.CANCELLED] } },
          data: { status: OrderStatus.REFUND_PENDING },
        });
        if (marked.count === 1 && lateOrder) {
          await this.ledger.postLatePayment(tx, {
            orderId: lateOrder.id, reference: lateOrder.reference, organisationId: lateOrder.event.organisationId,
            currency: lateOrder.currency, grossMinor: lateOrder.totalMinor,
          });
        }
        await tx.auditEvent.create({ data: { action: 'LATE_PAYMENT_REQUIRES_REFUND', entityType: 'TicketOrder', entityId: payment.orderId } });
        return false;
      }
      await this.ledger.postTicketSale(tx, {
        orderId: payment.orderId, reference: payment.order.reference,
        organisationId: payment.order.event.organisationId, currency: payment.order.currency,
        grossMinor: payment.order.totalMinor, commissionMinor: payment.order.commissionMinor,
        netMinor: payment.order.organiserNetMinor,
      });
      for (const line of payment.order.items) {
        for (let i = 0; i < line.quantity; i++) {
          await tx.ticket.create({ data: {
            orderId: payment.orderId, eventId: payment.order.eventId, ticketTypeId: line.ticketTypeId,
            ticketCode: `HT-${randomBytes(12).toString('hex').toUpperCase()}`,
          }});
        }
      }
      await tx.auditEvent.create({ data: { action: 'TICKET_ORDER_PAID', entityType: 'TicketOrder', entityId: payment.orderId } });
      return true;
    });
    if (issued) {
      try { await this.sendTicketConfirmation(paymentId); }
      catch (error) { this.logger.error('Ticket confirmation email failed after successful payment.', error instanceof Error ? error.stack : undefined); }
    }
  }

  private async sendTicketConfirmation(paymentId: string) {
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId }, include: {
      order: { include: { event: { include: { venue: true } }, tickets: { include: { ticketType: true } } } },
    }});
    if (!payment) return;
    const buyer = await this.prisma.user.findUnique({ where: { id: payment.order.buyerUserId }, select: { email: true, firstName: true } });
    if (!buyer) return;
    await this.email.sendTicketConfirmation({
      email: buyer.email, firstName: buyer.firstName, orderReference: payment.order.reference,
      eventTitle: payment.order.event.title, startsAt: payment.order.event.startsAt,
      venueName: payment.order.event.venue.name, city: payment.order.event.venue.city,
      tickets: payment.order.tickets.map(ticket => ({ ticketCode: ticket.ticketCode, ticketType: ticket.ticketType.name })),
    });
  }

  private async reversePayment(paymentId: string, reason: string) {
    await this.prisma.$transaction(async tx => {
      const payment = await tx.payment.findUnique({ where: { id: paymentId } });
      if (!payment) return;
      const order = await tx.ticketOrder.findUnique({ where: { id: payment.orderId }, include: { items: true, event: true } });
      if (!order) return;
      const refundRequest = await tx.refundRequest.findUnique({ where: { paymentId } });
      const changed = await tx.payment.updateMany({
        where: { id: paymentId, status: { in: [PaymentStatus.SUCCEEDED, PaymentStatus.PENDING, PaymentStatus.INITIATED] } },
        data: { status: PaymentStatus.REVERSED, providerStatus: reason },
      });
      if (changed.count !== 1) return;
      if (order.status === OrderStatus.PENDING_PAYMENT) {
        await tx.ticketOrder.updateMany({ where: { id: order.id, status: OrderStatus.PENDING_PAYMENT }, data: { status: OrderStatus.CANCELLED } });
        for (const line of order.items) await tx.ticketType.update({
          where: { id: line.ticketTypeId }, data: { soldQuantity: { decrement: line.quantity } },
        });
      } else if (order.status === OrderStatus.PAID) {
        await tx.ticketOrder.updateMany({ where: { id: order.id, status: OrderStatus.PAID }, data: { status: OrderStatus.REFUNDED } });
        await this.ledger.postReversal(tx, {
          orderId: order.id, reference: order.reference, organisationId: order.event.organisationId,
          currency: order.currency, grossMinor: order.totalMinor, commissionMinor: order.commissionMinor,
          netMinor: order.organiserNetMinor,
        }, refundRequest ? 'REFUND' : 'PAYMENT_REVERSAL');
        await tx.ticket.updateMany({
          where: { orderId: payment.orderId, status: TicketStatus.VALID },
          data: { status: TicketStatus.REFUNDED },
        });
      } else if (order.status === OrderStatus.REFUND_PENDING) {
        await tx.ticketOrder.updateMany({ where: { id: order.id, status: OrderStatus.REFUND_PENDING }, data: { status: OrderStatus.REFUNDED } });
        await this.ledger.postLatePaymentReversal(tx, {
          orderId: order.id, reference: order.reference, organisationId: order.event.organisationId,
          currency: order.currency, grossMinor: order.totalMinor,
        });
      }
      if (refundRequest && (refundRequest.status === RefundStatus.APPROVED || refundRequest.status === RefundStatus.PROCESSING)) {
        await tx.refundRequest.update({ where: { id: refundRequest.id }, data: { status: RefundStatus.COMPLETED, completedAt: new Date(), providerStatus: reason } });
      }
      await tx.auditEvent.create({ data: { action: 'PAYMENT_REVERSED_TICKETS_INVALIDATED', entityType: 'TicketOrder', entityId: payment.orderId } });
    });
  }

  private async releaseOrder(orderId: string, paymentStatus: PaymentStatus, reason: string) {
    await this.prisma.$transaction(async tx => {
      const payment = await tx.payment.findFirst({ where: { orderId }, orderBy: { createdAt: 'desc' } });
      if (payment) await tx.payment.updateMany({
        where: { id: payment.id, status: { in: [PaymentStatus.INITIATED, PaymentStatus.PENDING] } },
        data: { status: paymentStatus, providerStatus: reason },
      });
      const released = await tx.ticketOrder.updateMany({
        where: { id: orderId, status: OrderStatus.PENDING_PAYMENT },
        data: { status: paymentStatus === PaymentStatus.REVERSED ? OrderStatus.REFUND_PENDING : OrderStatus.CANCELLED },
      });
      if (released.count === 1) {
        const lines = await tx.ticketOrderItem.findMany({ where: { orderId } });
        for (const line of lines) await tx.ticketType.update({
          where: { id: line.ticketTypeId }, data: { soldQuantity: { decrement: line.quantity } },
        });
      }
    });
  }

  private signTicket(ticketId: string, secret: string) {
    return `${ticketId}.${createHmac('sha256', secret).update(ticketId).digest('base64url')}`;
  }
  private verifyTicketSignature(ticketId: string, signature: string, secret: string) {
    const expected = Buffer.from(createHmac('sha256', secret).update(ticketId).digest('base64url'));
    const actual = Buffer.from(signature);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }
}
