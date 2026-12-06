import { ConflictException } from '@nestjs/common';
import { EventCurrency, EventStatus, PaymentStatus, TicketOrderStatus } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentsService } from './payments.service';

describe('PaymentsService checkout idempotency', () => {
  let prisma: PrismaService;
  let config: ConfigService;
  let service: PaymentsService;

  const order = {
    id: 'order-id',
    userId: 'buyer-id',
    reference: 'HTORDER123',
    status: TicketOrderStatus.PENDING_PAYMENT,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    totalMinor: 2500,
    currency: EventCurrency.KES,
    items: [{
      category: {
        event: {
          status: EventStatus.PUBLISHED,
          organisation: { paymentSubaccountId: 'subaccount-123' },
        },
      },
    }],
  };

  beforeEach(() => {
    prisma = {
      ticketOrder: { findUnique: jest.fn().mockResolvedValue(order) },
      payment: { findFirst: jest.fn(), create: jest.fn() },
    } as unknown as PrismaService;
    config = { get: jest.fn() } as unknown as ConfigService;
    service = new PaymentsService(prisma, config);
  });

  it('returns the existing hosted checkout instead of creating another payment', async () => {
    (prisma.payment.findFirst as jest.Mock).mockResolvedValue({
      txRef: 'HTP_EXISTING',
      checkoutUrl: 'https://checkout.flutterwave.com/existing',
    });

    await expect(service.initiate('buyer-id', 'HTORDER123')).resolves.toEqual({
      paymentReference: 'HTP_EXISTING',
      checkoutUrl: 'https://checkout.flutterwave.com/existing',
      amount: 2500,
      currency: EventCurrency.KES,
      platformCommissionPercent: 10,
      expiresAt: order.expiresAt,
    });
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it('prevents a second checkout while the first provider request is still being prepared', async () => {
    (prisma.payment.findFirst as jest.Mock).mockResolvedValue({
      txRef: 'HTP_PENDING',
      checkoutUrl: null,
    });

    await expect(service.initiate('buyer-id', 'HTORDER123')).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it('only checks active initiated payments for reuse', async () => {
    (prisma.payment.findFirst as jest.Mock).mockResolvedValue(null);
    (config.get as jest.Mock).mockImplementation((key: string) => ({
      FLW_SECRET_KEY: 'test-secret',
      FLW_REDIRECT_URL: 'https://example.test/return',
    })[key]);
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'success', data: { link: 'https://checkout.flutterwave.com/new' } }),
    } as Response);
    (prisma.payment.create as jest.Mock).mockResolvedValue({ id: 'payment-id' });
    (prisma.payment as unknown as { update: jest.Mock }).update = jest.fn().mockResolvedValue({});

    await expect(service.initiate('buyer-id', 'HTORDER123')).resolves.toMatchObject({
      paymentReference: expect.stringMatching(/^HTP/),
      checkoutUrl: 'https://checkout.flutterwave.com/new',
    });
    expect(prisma.payment.findFirst).toHaveBeenCalledWith({
      where: { orderId: 'order-id', status: PaymentStatus.INITIATED },
      orderBy: { createdAt: 'desc' },
    });
    fetchMock.mockRestore();
  });
});
