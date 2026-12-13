import { TicketOrderStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TicketReservationExpiryService } from './ticket-reservation-expiry.service';

describe('TicketReservationExpiryService', () => {
  const now = new Date('2026-12-06T12:00:00.000Z');
  let prisma: PrismaService;
  let service: TicketReservationExpiryService;
  const tx = {
    ticketOrder: { updateMany: jest.fn() },
    ticketCategory: { update: jest.fn() },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    prisma = {
      ticketOrder: { findMany: jest.fn() },
      $transaction: jest.fn(),
    } as unknown as PrismaService;
    (prisma.$transaction as jest.Mock).mockImplementation(
      (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
    );
    service = new TicketReservationExpiryService(prisma);
  });

  it('expires pending orders and restores each reserved category quantity once', async () => {
    (prisma.ticketOrder.findMany as jest.Mock).mockResolvedValue([
      {
        id: 'order-1',
        items: [
          { categoryId: 'category-a', quantity: 2 },
          { categoryId: 'category-b', quantity: 1 },
        ],
      },
    ]);
    tx.ticketOrder.updateMany.mockResolvedValue({ count: 1 });
    tx.ticketCategory.update.mockResolvedValue({});

    await expect(service.releaseExpiredReservations(now)).resolves.toBe(1);

    expect(prisma.ticketOrder.findMany).toHaveBeenCalledWith({
      where: { status: TicketOrderStatus.PENDING_PAYMENT, expiresAt: { lte: now } },
      select: { id: true, items: { select: { categoryId: true, quantity: true } } },
      orderBy: { expiresAt: 'asc' },
      take: 100,
    });
    expect(tx.ticketOrder.updateMany).toHaveBeenCalledWith({
      where: { id: 'order-1', status: TicketOrderStatus.PENDING_PAYMENT, expiresAt: { lte: now } },
      data: { status: TicketOrderStatus.EXPIRED },
    });
    expect(tx.ticketCategory.update).toHaveBeenNthCalledWith(1, {
      where: { id: 'category-a' },
      data: { availableQuantity: { increment: 2 } },
    });
    expect(tx.ticketCategory.update).toHaveBeenNthCalledWith(2, {
      where: { id: 'category-b' },
      data: { availableQuantity: { increment: 1 } },
    });
  });

  it('does not restore inventory when another worker already claimed the order', async () => {
    (prisma.ticketOrder.findMany as jest.Mock).mockResolvedValue([
      { id: 'order-1', items: [{ categoryId: 'category-a', quantity: 2 }] },
    ]);
    tx.ticketOrder.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.releaseExpiredReservations(now)).resolves.toBe(0);
    expect(tx.ticketCategory.update).not.toHaveBeenCalled();
  });

  it('does nothing when there are no expired reservations', async () => {
    (prisma.ticketOrder.findMany as jest.Mock).mockResolvedValue([]);

    await expect(service.releaseExpiredReservations(now)).resolves.toBe(0);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
