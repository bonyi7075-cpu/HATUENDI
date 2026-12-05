import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';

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
      where: { role: { not: Role.CUSTOMER } },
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
