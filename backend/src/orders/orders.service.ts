import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Currency,
  EventStatus,
  OrderStatus,
  Prisma,
} from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../database/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';

const RESERVATION_MINUTES = 15;

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(customerId: string, dto: CreateOrderDto) {
    const aggregated = new Map<string, number>();
    for (const item of dto.items) {
      aggregated.set(item.ticketTypeId, (aggregated.get(item.ticketTypeId) ?? 0) + item.quantity);
    }
    if ([...aggregated.values()].some((quantity) => quantity > 10)) {
      throw new BadRequestException('A maximum of 10 tickets per ticket type is allowed');
    }

    return this.prisma.$transaction(async (tx) => {
      const ticketTypes = await tx.ticketType.findMany({
        where: { id: { in: [...aggregated.keys()] }, isActive: true },
        include: { event: true },
      });
      if (ticketTypes.length !== aggregated.size) {
        throw new NotFoundException('One or more ticket types are unavailable');
      }

      const currencies = new Set(ticketTypes.map((ticket) => ticket.currency));
      if (currencies.size !== 1) {
        throw new BadRequestException('An order can contain tickets in one currency only');
      }

      const now = new Date();
      let subtotalMinor = 0;
      let commissionMinor = 0;
      const lines: Array<{
        ticketTypeId: string;
        quantity: number;
        unitPriceMinor: number;
        commissionRate: Prisma.Decimal;
        commissionMinor: number;
      }> = [];

      for (const ticket of ticketTypes) {
        const quantity = aggregated.get(ticket.id)!;
        if (ticket.event.status !== EventStatus.PUBLISHED) {
          throw new BadRequestException('Tickets are not on sale for this event');
        }
        if (ticket.salesStart && ticket.salesStart > now) {
          throw new BadRequestException('Ticket sales have not started');
        }
        if (ticket.salesEnd && ticket.salesEnd <= now) {
          throw new BadRequestException('Ticket sales have ended');
        }

        const reserved = await tx.ticketType.updateMany({
          where: {
            id: ticket.id,
            isActive: true,
            quantityReserved: {
              lte: ticket.quantityTotal - ticket.quantitySold - quantity,
            },
          },
          data: { quantityReserved: { increment: quantity } },
        });
        if (reserved.count !== 1) {
          throw new ConflictException(`Not enough inventory for ${ticket.name}`);
        }

        const lineGross = ticket.priceMinor * quantity;
        if (!Number.isSafeInteger(lineGross)) {
          throw new BadRequestException('Order amount exceeds supported limits');
        }
        const lineCommission = Math.round(lineGross * Number(ticket.commissionRate));
        subtotalMinor += lineGross;
        commissionMinor += lineCommission;
        lines.push({
          ticketTypeId: ticket.id,
          quantity,
          unitPriceMinor: ticket.priceMinor,
          commissionRate: ticket.commissionRate,
          commissionMinor: lineCommission,
        });
      }

      if (!Number.isSafeInteger(subtotalMinor) || !Number.isSafeInteger(commissionMinor)) {
        throw new BadRequestException('Order amount exceeds supported limits');
      }

      const orderNumber = `HT-${Date.now()}-${randomBytes(4).toString('hex').toUpperCase()}`;
      const order = await tx.order.create({
        data: {
          orderNumber,
          customerId,
          currency: currencies.values().next().value as Currency,
          subtotalMinor,
          commissionMinor,
          totalMinor: subtotalMinor,
          status: OrderStatus.PENDING,
          expiresAt: new Date(now.getTime() + RESERVATION_MINUTES * 60_000),
          items: { create: lines },
        },
        include: { items: { include: { ticketType: true } } },
      });

      return order;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  listMine(customerId: string) {
    return this.prisma.order.findMany({
      where: { customerId },
      include: {
        items: { include: { ticketType: { include: { event: { include: { venue: true } } } } } },
        payments: { select: { id: true, provider: true, status: true, amountMinor: true, currency: true, createdAt: true } },
        tickets: { select: { id: true, eventId: true, status: true, issuedAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async expireReservations(): Promise<void> {
    const now = new Date();
    const expired = await this.prisma.order.findMany({
      where: {
        status: OrderStatus.PENDING,
        expiresAt: { lte: now },
      },
      select: { id: true },
      take: 100,
      orderBy: { expiresAt: 'asc' },
    });

    for (const candidate of expired) {
      await this.prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
          where: { id: candidate.id },
          include: { items: true },
        });
        if (!order || order.status !== OrderStatus.PENDING || !order.expiresAt || order.expiresAt > now) {
          return;
        }
        const changed = await tx.order.updateMany({
          where: { id: order.id, status: OrderStatus.PENDING, expiresAt: { lte: now } },
          data: { status: OrderStatus.EXPIRED },
        });
        if (changed.count !== 1) return;

        for (const item of order.items) {
          await tx.ticketType.update({
            where: { id: item.ticketTypeId },
            data: { quantityReserved: { decrement: item.quantity } },
          });
        }
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    }
  }

  async cancel(customerId: string, orderId: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, customerId },
        include: { items: true },
      });
      if (!order) throw new NotFoundException('Order not found');
      if (order.status !== OrderStatus.PENDING) {
        throw new BadRequestException('Only pending orders can be cancelled');
      }

      const updated = await tx.order.updateMany({
        where: { id: order.id, status: OrderStatus.PENDING },
        data: { status: OrderStatus.CANCELLED },
      });
      if (updated.count !== 1) throw new ConflictException('Order state changed; refresh and retry');

      for (const item of order.items) {
        await tx.ticketType.update({
          where: { id: item.ticketTypeId },
          data: { quantityReserved: { decrement: item.quantity } },
        });
      }
      return { id: order.id, status: OrderStatus.CANCELLED };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
}
