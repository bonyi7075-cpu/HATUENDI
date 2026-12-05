import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async summary() {
    const [events, upcomingEvents, orders, paidOrders, tickets, checkIns, revenue] = await Promise.all([
      this.prisma.event.count(),
      this.prisma.event.count({ where: { startsAt: { gte: new Date() }, status: 'PUBLISHED' } }),
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: OrderStatus.PAID } }),
      this.prisma.ticket.count(),
      this.prisma.checkIn.count(),
      this.prisma.order.groupBy({ by: ['currency'], where: { status: OrderStatus.PAID }, _sum: { totalMinor: true, commissionMinor: true } }),
    ]);
    return {
      events, upcomingEvents, orders, paidOrders, ticketsIssued: tickets, checkIns,
      revenue: revenue.map(row => ({ currency: row.currency, grossMinor: row._sum.totalMinor ?? 0, commissionMinor: row._sum.commissionMinor ?? 0 })),
    };
  }

  async ordersList(page = 1, pageSize = 25) {
    const take = Math.min(Math.max(pageSize, 1), 100);
    const skip = (Math.max(page, 1) - 1) * take;
    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        skip, take, orderBy: { createdAt: 'desc' },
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
        skip, take, orderBy: { createdAt: 'desc' },
        select: {
          id: true, provider: true, status: true, amountMinor: true, currency: true, createdAt: true,
          order: { select: { orderNumber: true, customer: { select: { email: true } } } },
        },
      }),
      this.prisma.payment.count(),
    ]);
    return { items, total, page: Math.max(page, 1), pageSize: take };
  }
}
