import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Currency, OrderStatus, PaymentProvider, PaymentStatus, Prisma } from '@prisma/client';
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { NotificationsService } from '../notifications/notifications.service';
import { createTicketToken, hashTicketToken } from '../security/qr-token';
import { PrismaService } from '../database/prisma.service';
import { InitiatePaymentDto } from './dto/initiate-payment.dto';

type JsonRecord = Record<string, any>;

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService, private readonly notifications: NotificationsService) {}

  async initiate(customerId: string, orderId: string, dto: InitiatePaymentDto) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, customerId }, include: { customer: true } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.status !== OrderStatus.PENDING || !order.expiresAt || order.expiresAt <= new Date()) throw new ConflictException('Order is no longer payable');
    if (dto.provider === 'DARAJA' && order.currency !== Currency.KES) throw new BadRequestException('M-Pesa is only available for KES orders');
    if (dto.provider === 'DARAJA' && !dto.phoneNumber) throw new BadRequestException('A Kenyan M-Pesa phone number is required');

    const provider = dto.provider as PaymentProvider;
    const key = createHash('sha256').update(order.id + ':' + provider + ':' + randomUUID()).digest('hex');
    const payment = await this.prisma.$transaction(async tx => {
      const active = await tx.payment.findFirst({
        where: { orderId: order.id, status: { in: [PaymentStatus.INITIATED, PaymentStatus.PENDING] } },
        select: { id: true },
      });
      if (active) throw new ConflictException('A payment attempt is already active for this order');
      return tx.payment.create({ data: {
        orderId: order.id, provider, currency: order.currency, amountMinor: order.totalMinor,
        status: PaymentStatus.INITIATED, idempotencyKey: key,
      } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    try {
      if (provider === PaymentProvider.DARAJA) {
        const result = await this.startDaraja(order.orderNumber, order.totalMinor, dto.phoneNumber!);
        await this.prisma.payment.update({ where: { id: payment.id }, data: {
          providerReference: result.checkoutRequestId, status: PaymentStatus.PENDING,
          attempts: { create: { status: PaymentStatus.PENDING, providerRef: result.checkoutRequestId, message: 'STK Push submitted' } },
        } });
        return { paymentId: payment.id, provider: 'DARAJA', status: 'PENDING', customerMessage: result.customerMessage };
      }
      const result = await this.startFlutterwave(payment.id, order.orderNumber, order.totalMinor, order.currency,
        order.customer.email, dto.customerName || (order.customer.firstName + ' ' + order.customer.lastName));
      await this.prisma.payment.update({ where: { id: payment.id }, data: {
        providerReference: result.txRef, status: PaymentStatus.PENDING,
        attempts: { create: { status: PaymentStatus.PENDING, providerRef: result.txRef, message: 'Hosted checkout created' } },
      } });
      return { paymentId: payment.id, provider: 'FLUTTERWAVE', status: 'PENDING', checkoutUrl: result.checkoutUrl, transactionReference: result.txRef };
    } catch (error) {
      await this.prisma.payment.update({ where: { id: payment.id }, data: {
        status: PaymentStatus.FAILED,
        attempts: { create: { status: PaymentStatus.FAILED, message: error instanceof Error ? error.message.slice(0, 500) : 'Provider initiation failed' } },
      } });
      if (error instanceof BadRequestException || error instanceof ConflictException) throw error;
      this.logger.error('Payment provider initiation failed for payment ' + payment.id);
      throw new ServiceUnavailableException('Payment provider is temporarily unavailable');
    }
  }

  async handleDarajaCallback(payload: JsonRecord) {
    const callback = payload?.Body?.stkCallback;
    const checkoutId = callback?.CheckoutRequestID;
    if (typeof checkoutId !== 'string' || !checkoutId) throw new BadRequestException('Invalid M-Pesa callback');
    const payment = await this.prisma.payment.findFirst({ where: { provider: PaymentProvider.DARAJA, providerReference: checkoutId }, include: { order: true } });
    if (!payment || payment.status === PaymentStatus.SUCCEEDED) return { accepted: true };
    if (Number(callback.ResultCode) !== 0) {
      await this.failPayment(payment.id, String(callback.ResultDesc || 'M-Pesa payment not completed'));
      return { accepted: true };
    }
    const items = callback.CallbackMetadata?.Item as Array<{ Name: string; Value?: string | number }> | undefined;
    const amount = items?.find(x => x.Name === 'Amount')?.Value;
    const receipt = items?.find(x => x.Name === 'MpesaReceiptNumber')?.Value;
    if (typeof amount !== 'number' || amount * 100 !== payment.amountMinor || typeof receipt !== 'string') {
      await this.failPayment(payment.id, 'M-Pesa callback amount or receipt mismatch');
      return { accepted: true };
    }
    const query = await this.queryDaraja(checkoutId);
    if (String(query.ResultCode) !== '0') {
      await this.failPayment(payment.id, 'M-Pesa transaction query did not confirm success');
      return { accepted: true };
    }
    await this.markPaid(payment.id, String(receipt), { checkoutRequestId: checkoutId, receipt });
    return { accepted: true };
  }

  async handleFlutterwaveWebhook(signature: string | undefined, payload: JsonRecord) {
    const secretHash = this.config.get<string>('FLW_SECRET_HASH');
    if (!secretHash || !signature || !this.safeEqual(signature, secretHash)) throw new UnauthorizedException('Invalid payment webhook signature');
    const transactionId = payload?.data?.id;
    const txRef = payload?.data?.tx_ref;
    if (!transactionId || typeof txRef !== 'string') throw new BadRequestException('Invalid Flutterwave webhook payload');
    const payment = await this.prisma.payment.findFirst({ where: { provider: PaymentProvider.FLUTTERWAVE, providerReference: txRef } });
    if (!payment || payment.status === PaymentStatus.SUCCEEDED) return { accepted: true };
    const verified = await this.verifyFlutterwave(String(transactionId));
    if (verified.status !== 'successful' || verified.tx_ref !== txRef || verified.currency !== payment.currency ||
        Math.round(Number(verified.amount) * 100) !== payment.amountMinor) {
      await this.failPayment(payment.id, 'Flutterwave verification did not match order amount, currency or reference');
      return { accepted: true };
    }
    await this.markPaid(payment.id, String(transactionId), verified);
    return { accepted: true };
  }

  private async markPaid(paymentId: string, receipt: string, providerPayload: JsonRecord) {
    const result = await this.prisma.$transaction(async tx => {
      const payment = await tx.payment.findUnique({ where: { id: paymentId }, include: { order: { include: { items: true } } } });
      if (!payment || payment.status === PaymentStatus.SUCCEEDED) return { orderId: null as string | null, latePayment: false };
      const now = new Date();
      const reservationExpired = !payment.order.expiresAt || payment.order.expiresAt <= now;
      const normalSettlement = payment.order.status === OrderStatus.PENDING && !reservationExpired;

      if (!normalSettlement) {
        const canFlagForReview = payment.order.status === OrderStatus.EXPIRED ||
          payment.order.status === OrderStatus.CANCELLED ||
          (payment.order.status === OrderStatus.PENDING && reservationExpired);
        if (!canFlagForReview) throw new ConflictException('Order is not eligible for payment settlement');

        const p = await tx.payment.updateMany({
          where: { id: payment.id, status: { in: [PaymentStatus.INITIATED, PaymentStatus.PENDING] } },
          data: { status: PaymentStatus.SUCCEEDED, providerPayload: providerPayload as Prisma.InputJsonValue, verifiedAt: now },
        });
        if (p.count !== 1) return { orderId: null as string | null, latePayment: false };

        if (payment.order.status === OrderStatus.PENDING) {
          for (const item of payment.order.items) {
            const released = await tx.ticketType.updateMany({
              where: { id: item.ticketTypeId, quantityReserved: { gte: item.quantity } },
              data: { quantityReserved: { decrement: item.quantity } },
            });
            if (released.count !== 1) throw new ConflictException('Expired reservation inventory could not be released');
          }
        }

        const moved = await tx.order.updateMany({
          where: { id: payment.orderId, status: payment.order.status },
          data: { status: OrderStatus.PAYMENT_REVIEW },
        });
        if (moved.count !== 1) throw new ConflictException('Order state changed during late-payment review');

        await tx.paymentAttempt.create({
          data: { paymentId, status: PaymentStatus.SUCCEEDED, providerRef: receipt, message: 'Provider verified a late payment; manual finance review required' },
        });
        await tx.auditLog.create({
          data: {
            actorId: payment.order.customerId,
            action: 'LATE_PAYMENT_REVIEW_REQUIRED',
            entityType: 'Payment',
            entityId: payment.id,
            metadata: { orderNumber: payment.order.orderNumber, amountMinor: payment.amountMinor, currency: payment.currency, provider: payment.provider, receipt },
          },
        });
        return { orderId: payment.orderId, latePayment: true };
      }

      const p = await tx.payment.updateMany({
        where: { id: payment.id, status: { in: [PaymentStatus.INITIATED, PaymentStatus.PENDING] } },
        data: { status: PaymentStatus.SUCCEEDED, providerPayload: providerPayload as Prisma.InputJsonValue, verifiedAt: now },
      });
      if (p.count !== 1) return { orderId: null as string | null, latePayment: false };
      const o = await tx.order.updateMany({ where: { id: payment.orderId, status: OrderStatus.PENDING }, data: { status: OrderStatus.PAID } });
      if (o.count !== 1) throw new ConflictException('Order was already processed');
      const qrSecret = this.config.get<string>('QR_SIGNING_SECRET');
      if (!qrSecret || qrSecret.length < 32) throw new ServiceUnavailableException('QR_SIGNING_SECRET must contain at least 32 characters');
      for (const item of payment.order.items) {
        const stock = await tx.ticketType.updateMany({
          where: { id: item.ticketTypeId, quantityReserved: { gte: item.quantity } },
          data: { quantityReserved: { decrement: item.quantity }, quantitySold: { increment: item.quantity } },
        });
        if (stock.count !== 1) throw new ConflictException('Reserved inventory could not be confirmed');
        const ticketType = await tx.ticketType.findUnique({ where: { id: item.ticketTypeId }, select: { eventId: true } });
        if (!ticketType) throw new ConflictException('Ticket type no longer exists');
        for (let index = 0; index < item.quantity; index += 1) {
          const ticketId = randomBytes(16).toString('hex');
          const qrToken = createTicketToken(ticketId, qrSecret);
          await tx.ticket.create({
            data: { id: ticketId, orderId: payment.orderId, eventId: ticketType.eventId, tokenHash: hashTicketToken(qrToken) },
          });
        }
      }
      await tx.paymentAttempt.create({ data: { paymentId, status: PaymentStatus.SUCCEEDED, providerRef: receipt, message: 'Provider transaction verified' } });
      await tx.commissionLedgerEntry.create({ data: {
        orderId: payment.orderId, currency: payment.order.currency,
        rate: new Prisma.Decimal(payment.order.commissionMinor).div(payment.order.subtotalMinor || 1),
        grossMinor: payment.order.subtotalMinor, commissionMinor: payment.order.commissionMinor,
      } });
      await tx.auditLog.create({ data: {
        actorId: payment.order.customerId,
        action: 'PAYMENT_VERIFIED',
        entityType: 'Payment',
        entityId: payment.id,
        metadata: { provider: payment.provider, orderNumber: payment.order.orderNumber, amountMinor: payment.amountMinor, currency: payment.currency },
      } });
      return { orderId: payment.orderId, latePayment: false };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (result.orderId && !result.latePayment) {
      await this.notifications.sendTicketConfirmation(result.orderId);
    }
  }

  private async failPayment(id: string, message: string) {
    await this.prisma.$transaction(async tx => {
      const changed = await tx.payment.updateMany({
        where: { id, status: { in: [PaymentStatus.INITIATED, PaymentStatus.PENDING] } },
        data: { status: PaymentStatus.FAILED },
      });
      if (changed.count === 1) {
        await tx.paymentAttempt.create({
          data: { paymentId: id, status: PaymentStatus.FAILED, message: message.slice(0, 500) },
        });
      }
    });
  }

  private async startDaraja(orderNumber: string, amountMinor: number, phone: string) {
    if (amountMinor % 100 !== 0) throw new BadRequestException('M-Pesa STK Push supports whole KES amounts only');
    const token = await this.darajaToken();
    const shortcode = this.required('DARAJA_SHORTCODE');
    const passkey = this.required('DARAJA_PASSKEY');
    const timestamp = new Date().toISOString().replace(/[-T:Z.]/g, '').slice(0, 14);
    const password = Buffer.from(shortcode + passkey + timestamp).toString('base64');
    const response = await fetch(this.darajaBase() + '/mpesa/stkpush/v1/processrequest', {
      method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: shortcode, Password: password, Timestamp: timestamp,
        TransactionType: this.config.get<string>('DARAJA_TRANSACTION_TYPE') || 'CustomerPayBillOnline',
        Amount: amountMinor / 100, PartyA: phone, PartyB: shortcode, PhoneNumber: phone,
        CallBackURL: this.required('DARAJA_CALLBACK_URL'), AccountReference: orderNumber.slice(0, 12),
        TransactionDesc: ('HATUENDI ' + orderNumber).slice(0, 13),
      }),
    });
    const data = await response.json() as JsonRecord;
    if (!response.ok || data.ResponseCode !== '0' || !data.CheckoutRequestID) throw new Error(data.errorMessage || data.ResponseDescription || 'Daraja request failed');
    return { checkoutRequestId: String(data.CheckoutRequestID), customerMessage: String(data.CustomerMessage || 'Check your phone to complete payment') };
  }

  private async queryDaraja(checkoutId: string): Promise<JsonRecord> {
    const token = await this.darajaToken();
    const shortcode = this.required('DARAJA_SHORTCODE');
    const timestamp = new Date().toISOString().replace(/[-T:Z.]/g, '').slice(0, 14);
    const password = Buffer.from(shortcode + this.required('DARAJA_PASSKEY') + timestamp).toString('base64');
    const response = await fetch(this.darajaBase() + '/mpesa/stkpushquery/v1/query', {
      method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ BusinessShortCode: shortcode, Password: password, Timestamp: timestamp, CheckoutRequestID: checkoutId }),
    });
    const data = await response.json() as JsonRecord;
    if (!response.ok) throw new Error('Daraja transaction query failed');
    return data;
  }

  private async darajaToken(): Promise<string> {
    const credentials = Buffer.from(this.required('DARAJA_CONSUMER_KEY') + ':' + this.required('DARAJA_CONSUMER_SECRET')).toString('base64');
    const response = await fetch(this.darajaBase() + '/oauth/v1/generate?grant_type=client_credentials', { headers: { Authorization: 'Basic ' + credentials } });
    const data = await response.json() as JsonRecord;
    if (!response.ok || !data.access_token) throw new Error('Daraja authentication failed');
    return String(data.access_token);
  }

  private async startFlutterwave(paymentId: string, orderNumber: string, amountMinor: number, currency: Currency, email: string, name: string) {
    const txRef = 'HT-' + orderNumber + '-' + paymentId.slice(-8);
    const response = await fetch('https://api.flutterwave.com/v3/payments', {
      method: 'POST', headers: { Authorization: 'Bearer ' + this.required('FLW_SECRET_KEY'), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tx_ref: txRef, amount: (amountMinor / 100).toFixed(2), currency,
        redirect_url: this.required('FLW_REDIRECT_URL'), customer: { email, name },
        meta: { orderNumber, paymentId }, customizations: { title: 'HATUENDI Tickets', description: 'Payment for ' + orderNumber },
      }),
    });
    const data = await response.json() as JsonRecord;
    if (!response.ok || data.status !== 'success' || !data.data?.link) throw new Error(data.message || 'Flutterwave checkout could not be created');
    return { txRef, checkoutUrl: String(data.data.link) };
  }

  private async verifyFlutterwave(id: string): Promise<JsonRecord> {
    const response = await fetch('https://api.flutterwave.com/v3/transactions/' + encodeURIComponent(id) + '/verify', {
      headers: { Authorization: 'Bearer ' + this.required('FLW_SECRET_KEY') },
    });
    const data = await response.json() as JsonRecord;
    if (!response.ok || data.status !== 'success' || !data.data) throw new Error('Flutterwave verification failed');
    return data.data as JsonRecord;
  }

  private required(name: string): string {
    const value = this.config.get<string>(name);
    if (!value) throw new ServiceUnavailableException('Payment provider configuration missing: ' + name);
    return value;
  }
  private darajaBase() {
    return this.config.get<string>('DARAJA_ENV') === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';
  }
  private safeEqual(a: string, b: string) {
    const left = Buffer.from(a); const right = Buffer.from(b);
    return left.length === right.length && timingSafeEqual(left, right);
  }
}
