import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { TicketOrderStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const EXPIRY_INTERVAL_MS = 30_000;
const EXPIRY_BATCH_SIZE = 100;

@Injectable()
export class TicketReservationExpiryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TicketReservationExpiryService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      void this.releaseExpiredReservations().catch((error: unknown) => {
        this.logger.error('Scheduled ticket reservation expiry failed.', error instanceof Error ? error.stack : undefined);
      });
    }, EXPIRY_INTERVAL_MS);
    this.timer.unref?.();

    void this.releaseExpiredReservations().catch((error: unknown) => {
      this.logger.error('Initial ticket reservation expiry failed.', error instanceof Error ? error.stack : undefined);
    });
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async releaseExpiredReservations(now = new Date()): Promise<number> {
    if (this.running) return 0;
    this.running = true;

    try {
      const expiredOrders = await this.prisma.ticketOrder.findMany({
        where: {
          status: TicketOrderStatus.PENDING_PAYMENT,
          expiresAt: { lte: now },
        },
        select: {
          id: true,
          items: { select: { categoryId: true, quantity: true } },
        },
        orderBy: { expiresAt: 'asc' },
        take: EXPIRY_BATCH_SIZE,
      });

      let released = 0;
      for (const order of expiredOrders) {
        const wasReleased = await this.prisma.$transaction(async (tx) => {
          const claimed = await tx.ticketOrder.updateMany({
            where: {
              id: order.id,
              status: TicketOrderStatus.PENDING_PAYMENT,
              expiresAt: { lte: now },
            },
            data: { status: TicketOrderStatus.EXPIRED },
          });

          if (claimed.count !== 1) return false;

          for (const item of order.items) {
            await tx.ticketCategory.update({
              where: { id: item.categoryId },
              data: { availableQuantity: { increment: item.quantity } },
            });
          }

          return true;
        });

        if (wasReleased) released += 1;
      }

      if (released > 0) {
        this.logger.log(`Released expired ticket reservations for ${released} orders.`);
      }
      return released;
    } finally {
      this.running = false;
    }
  }
}
