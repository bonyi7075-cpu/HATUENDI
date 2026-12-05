import { BadRequestException, ConflictException, Injectable, NotFoundException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrderStatus, PaymentStatus, Prisma, RefundStatus, Role, TicketStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {}

  async summary() {
    const [events, upcomingEvents, orders, paidOrders, tickets, checkIns, revenue] = await Promise.all([
      this.prisma.event.count(),
      this.prisma.event.count({ where: { startsAt: { gte: new Date() }, status: 'PUBLISHED' } }),
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: OrderStatus.PAID } }),
      this.prisma.ticket.count(),
      this.prisma.checkIn.count(),
      this.prisma.order.groupBy({
        by: ['currency'],
        where: { status: OrderStatus.PAID },
        _sum: { totalMinor: true, commissionMinor: true },
      }),
    ]);
    return {
      events,
      upcomingEvents,
      orders,
      paidOrders,
      ticketsIssued: tickets,
      checkIns,
      revenue: revenue.map(row => ({
        currency: row.currency,
        grossMinor: row._sum.totalMinor ?? 0,
        commissionMinor: row._sum.commissionMinor ?? 0,
      })),
    };
  }

  async ordersList(page = 1, pageSize = 25) {
    const take = Math.min(Math.max(pageSize, 1), 100);
    const skip = (Math.max(page, 1) - 1) * take;
    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, email: true } },
          items: { include: { ticketType: { select: { name: true, event: { select: { title: true } } } } } },
          payments: { select: { provider: true, status: true, amountMinor: true, currency: true, verifiedAt: true } },
          _count: { select: { tickets: true } },
        },
      }),
      this.prisma.order.count(),
    ]);
    return { items, total, page: Math.max(page, 1), pageSize: take };
  }

  async paymentsList(page = 1, pageSize = 25) {
    const take = Math.min(Math.max(pageSize, 1), 100);
    const skip = (Math.max(page, 1) - 1) * take;
    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          provider: true,
          status: true,
          amountMinor: true,
          currency: true,
          createdAt: true,
          order: { select: { orderNumber: true, customer: { select: { email: true } } } },
        },
      }),
      this.prisma.payment.count(),
    ]);
    return { items, total, page: Math.max(page, 1), pageSize: take };
  }

  usersList() {
    return this.prisma.user.findMany({
      take: 100,
      select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true, createdAt: true },
      orderBy: [{ role: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async updateUser(actorId: string, userId: string, dto: UpdateUserDto) {
    return this.prisma.$transaction(async tx => {
      const existing = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true, isActive: true },
      });
      if (!existing) throw new NotFoundException('User not found');
      if (dto.role === Role.SUPER_ADMIN && existing.role !== Role.SUPER_ADMIN) {
        throw new BadRequestException('Super Admin role assignment must use the controlled bootstrap process');
      }

      const removingLastSuperAdmin = existing.role === Role.SUPER_ADMIN &&
        ((dto.role !== undefined && dto.role !== Role.SUPER_ADMIN) || dto.isActive === false);
      if (removingLastSuperAdmin) {
        const activeSuperAdmins = await tx.user.count({
          where: { role: Role.SUPER_ADMIN, isActive: true },
        });
        if (activeSuperAdmins <= 1) {
          throw new BadRequestException('The last active Super Admin cannot be demoted or deactivated');
        }
      }

      const updated = await tx.user.update({
        where: { id: userId },
        data: {
          ...(dto.role !== undefined ? { role: dto.role } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        },
        select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true },
      });
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'USER_ACCESS_UPDATED',
          entityType: 'User',
          entityId: userId,
          metadata: {
            previousRole: existing.role,
            previousActive: existing.isActive,
            newRole: updated.role,
            newActive: updated.isActive,
          },
        },
      });
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }


  async refundsList(page = 1, pageSize = 25) {
    const take = Math.min(Math.max(pageSize, 1), 100);
    const skip = (Math.max(page, 1) - 1) * take;
    const [items, total] = await Promise.all([
      this.prisma.refund.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, orderId: true, paymentId: true, reason: true, amountMinor: true,
          currency: true, status: true, providerReference: true, requestedBy: true,
          processedBy: true, createdAt: true, updatedAt: true,
          order: { select: { orderNumber: true, customer: { select: { email: true } } } },
          payment: { select: { provider: true, status: true } },
        },
      }),
      this.prisma.refund.count(),
    ]);
    return { items, total, page: Math.max(page, 1), pageSize: take };
  }

  async requestRefund(actorId: string, orderId: string, reason: string) {
    const created = await this.prisma.$transaction(async tx => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { payments: true, refunds: true, tickets: true },
      });
      if (!order) throw new NotFoundException('Order not found');
      if (order.status !== OrderStatus.PAID && order.status !== OrderStatus.PAYMENT_REVIEW) throw new BadRequestException('Only paid or payment-review orders can be refunded');
      if (order.tickets.some(ticket => ticket.status === TicketStatus.USED)) {
        throw new BadRequestException('An order with checked-in tickets cannot be fully refunded');
      }
      if (order.refunds.some(refund => refund.status === RefundStatus.REQUESTED || refund.status === RefundStatus.PROCESSING || refund.status === RefundStatus.SUCCEEDED)) {
        throw new ConflictException('This order already has an active or completed refund');
      }
      const payment = order.payments.find(item => item.status === PaymentStatus.SUCCEEDED);
      if (!payment) throw new BadRequestException('No successful payment is available to refund');

      const refund = await tx.refund.create({
        data: {
          orderId: order.id,
          paymentId: payment.id,
          requestedBy: actorId,
          reason: reason.trim(),
          amountMinor: order.totalMinor,
          currency: order.currency,
          status: RefundStatus.REQUESTED,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'REFUND_REQUESTED',
          entityType: 'Refund',
          entityId: refund.id,
          metadata: { orderNumber: order.orderNumber, amountMinor: refund.amountMinor, currency: refund.currency, provider: payment.provider },
        },
      });
      return { refund, payment };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (created.payment.provider === 'FLUTTERWAVE') {
      return this.submitFlutterwaveRefund(created.refund.id, created.payment.id, created.refund.amountMinor);
    }
    return created.refund;
  }

  private async submitFlutterwaveRefund(refundId: string, paymentId: string, amountMinor: number) {
    const secret = this.config.get<string>('FLW_SECRET_KEY');
    const attempt = await this.prisma.paymentAttempt.findFirst({
      where: { paymentId, status: PaymentStatus.SUCCEEDED, providerRef: { not: null } },
      orderBy: { createdAt: 'desc' },
    });
    if (!secret || !attempt?.providerRef) return this.prisma.refund.findUnique({ where: { id: refundId } });

    try {
      const response = await fetch('https://api.flutterwave.com/v3/transactions/' + encodeURIComponent(attempt.providerRef) + '/refund', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: (amountMinor / 100).toFixed(2) }),
      });
      const data = await response.json() as Record<string, any>;
      if (!response.ok || data.status !== 'success') {
        await this.prisma.refund.update({
          where: { id: refundId },
          data: { status: RefundStatus.FAILED },
        });
        this.logger.warn('Flutterwave refund request failed for refund ' + refundId);
        return this.prisma.refund.findUnique({ where: { id: refundId } });
      }
      const providerReference = String(data.data?.id || data.data?.flw_ref || attempt.providerRef);
      const refund = await this.prisma.refund.update({
        where: { id: refundId },
        data: { status: RefundStatus.PROCESSING, providerReference },
      });
      return refund;
    } catch (error) {
      this.logger.error('Flutterwave refund request could not be submitted for ' + refundId);
      return this.prisma.refund.findUnique({ where: { id: refundId } });
    }
  }

  async completeRefund(actorId: string, refundId: string, providerReference: string) {
    return this.prisma.$transaction(async tx => {
      const refund = await tx.refund.findUnique({
        where: { id: refundId },
        include: { order: { include: { items: true, tickets: true } }, payment: true },
      });
      if (!refund) throw new NotFoundException('Refund not found');
      if (refund.status !== RefundStatus.REQUESTED && refund.status !== RefundStatus.PROCESSING) {
        throw new BadRequestException('Only requested or processing refunds can be completed');
      }
      if (refund.order.tickets.some(ticket => ticket.status === TicketStatus.USED)) {
        throw new BadRequestException('An order with checked-in tickets cannot be refunded');
      }

      const changed = await tx.refund.updateMany({
        where: { id: refund.id, status: { in: [RefundStatus.REQUESTED, RefundStatus.PROCESSING] } },
        data: { status: RefundStatus.SUCCEEDED, processedBy: actorId, providerReference: providerReference.trim() },
      });
      if (changed.count !== 1) throw new ConflictException('Refund state changed; refresh and retry');

      const paymentChanged = await tx.payment.updateMany({
        where: { id: refund.paymentId, status: PaymentStatus.SUCCEEDED },
        data: { status: PaymentStatus.REFUNDED },
      });
      if (paymentChanged.count !== 1) throw new ConflictException('Payment is not in a refundable state');

      const orderChanged = await tx.order.updateMany({
        where: { id: refund.orderId, status: { in: [OrderStatus.PAID, OrderStatus.PAYMENT_REVIEW] } },
        data: { status: OrderStatus.REFUNDED },
      });
      if (orderChanged.count !== 1) throw new ConflictException('Order is not in a refundable state');

      await tx.ticket.updateMany({
        where: { orderId: refund.orderId, status: TicketStatus.VALID },
        data: { status: TicketStatus.REFUNDED },
      });
      if (refund.order.status === OrderStatus.PAID) for (const item of refund.order.items) {
        const stock = await tx.ticketType.updateMany({
          where: { id: item.ticketTypeId, quantitySold: { gte: item.quantity } },
          data: { quantitySold: { decrement: item.quantity } },
        });
        if (stock.count !== 1) throw new ConflictException('Ticket inventory could not be restored');
      }
      await tx.auditLog.create({
        data: {
          actorId,
          action: 'REFUND_COMPLETED',
          entityType: 'Refund',
          entityId: refund.id,
          metadata: { orderId: refund.orderId, amountMinor: refund.amountMinor, currency: refund.currency, providerReference },
        },
      });
      return { id: refund.id, status: RefundStatus.SUCCEEDED };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async rejectRefund(actorId: string, refundId: string, reason: string) {
    return this.prisma.$transaction(async tx => {
      const refund = await tx.refund.findUnique({ where: { id: refundId } });
      if (!refund) throw new NotFoundException('Refund not found');
      if (refund.status !== RefundStatus.REQUESTED) {
        throw new BadRequestException('Only unsubmitted refund requests can be rejected');
      }
      const updated = await tx.refund.updateMany({
        where: { id: refundId, status: RefundStatus.REQUESTED },
        data: { status: RefundStatus.REJECTED, processedBy: actorId, reason: refund.reason + ' | Rejected: ' + reason.trim() },
      });
      if (updated.count !== 1) throw new ConflictException('Refund state changed; refresh and retry');
      await tx.auditLog.create({
        data: { actorId, action: 'REFUND_REJECTED', entityType: 'Refund', entityId: refundId, metadata: { reason: reason.trim() } },
      });
      return { id: refundId, status: RefundStatus.REJECTED };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  auditLogs(page = 1, pageSize = 50) {
    const take = Math.min(Math.max(pageSize, 1), 100);
    const skip = (Math.max(page, 1) - 1) * take;
    return this.prisma.auditLog.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        actorId: true,
        action: true,
        entityType: true,
        entityId: true,
        metadata: true,
        createdAt: true,
      },
    });
  }
}
