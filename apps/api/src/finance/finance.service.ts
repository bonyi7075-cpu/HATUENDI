import { ConflictException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { EventCurrency, OrderStatus, PaymentStatus, RefundStatus, SettlementStatus, MembershipRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PesapalClient } from '../payments/pesapal.client';
import { LedgerService } from './ledger.service';
import { ReviewFinanceDto } from './dto/review-finance.dto';
import { RequestSettlementDto } from './dto/request-settlement.dto';

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService, private readonly pesapal: PesapalClient, private readonly ledger: LedgerService) {}

  async requestRefund(userId: string, reference: string, reason: string) {
    const order = await this.prisma.ticketOrder.findUnique({
      where: { reference },
      include: { event: true, payments: { where: { status: PaymentStatus.SUCCEEDED }, orderBy: { createdAt: 'desc' } } },
    });
    if (!order || order.buyerUserId !== userId) throw new NotFoundException('Paid order not found.');
    if (order.status !== OrderStatus.PAID) throw new ConflictException('Only paid orders can be refunded.');
    if (order.event.startsAt <= new Date()) throw new ConflictException('Refund requests must be submitted before the event starts.');
    const payment = order.payments[0];
    if (!payment?.confirmationCode) throw new ConflictException('The provider has not supplied a refundable payment confirmation.');
    const existing = await this.prisma.refundRequest.findUnique({ where: { orderId: order.id } });
    let request: { id: string; status: RefundStatus; amountMinor: number };
    if (existing) {
      const reopened = await this.prisma.refundRequest.updateMany({
        where: { id: existing.id, status: { in: [RefundStatus.REJECTED, RefundStatus.FAILED] } },
        data: { status: RefundStatus.REQUESTED, reason: reason.trim(), amountMinor: order.totalMinor,
          reviewedByUserId: null, reviewNotes: null, providerStatus: null, submittedAt: null, completedAt: null },
      });
      if (reopened.count !== 1) throw new ConflictException('A refund request is already active or completed for this order.');
      request = await this.prisma.refundRequest.findUniqueOrThrow({ where: { id: existing.id } });
    } else {
      request = await this.prisma.refundRequest.create({ data: {
        orderId: order.id, paymentId: payment.id, requestedByUserId: userId,
        amountMinor: order.totalMinor, reason: reason.trim(),
      }});
    }
    await this.prisma.auditEvent.create({ data: { actorUserId: userId, action: 'REFUND_REQUESTED', entityType: 'RefundRequest', entityId: request.id } });
    return { id: request.id, status: request.status, amountMinor: request.amountMinor, currency: order.currency };
  }

  async listPendingRefunds() {
    return this.prisma.refundRequest.findMany({
      where: { status: RefundStatus.REQUESTED },
      include: { order: { select: { reference: true, totalMinor: true, currency: true, event: { select: { title: true, startsAt: true } } } },
        payment: { select: { paymentMethod: true, confirmationCode: true } },
        requestedBy: { select: { id: true, email: true, firstName: true, lastName: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async reviewRefund(reviewerId: string, refundId: string, dto: ReviewFinanceDto) {
    const refund = await this.prisma.refundRequest.findUnique({
      where: { id: refundId }, include: { payment: true, order: true, requestedBy: true },
    });
    if (!refund) throw new NotFoundException('Refund request not found.');
    if (refund.status !== RefundStatus.REQUESTED) throw new ConflictException('Refund request has already been reviewed.');
    if (dto.decision === 'REJECT') {
      const changed = await this.prisma.refundRequest.updateMany({
        where: { id: refundId, status: RefundStatus.REQUESTED },
        data: { status: RefundStatus.REJECTED, reviewedByUserId: reviewerId, reviewNotes: dto.notes || null },
      });
      if (changed.count !== 1) throw new ConflictException('Refund request has already been reviewed.');
      await this.prisma.auditEvent.create({ data: { actorUserId: reviewerId, action: 'REFUND_REJECTED', entityType: 'RefundRequest', entityId: refundId } });
      return { id: refundId, status: RefundStatus.REJECTED };
    }
    if (!refund.payment.confirmationCode) throw new ConflictException('Payment confirmation code is missing; cannot request provider refund.');
    const claimed = await this.prisma.refundRequest.updateMany({
      where: { id: refundId, status: RefundStatus.REQUESTED },
      data: { status: RefundStatus.APPROVED, reviewedByUserId: reviewerId, reviewNotes: dto.notes || null },
    });
    if (claimed.count !== 1) throw new ConflictException('Refund request has already been reviewed.');
    const reviewer = await this.prisma.user.findUnique({ where: { id: reviewerId }, select: { email: true, firstName: true, lastName: true } });
    try {
      const result = await this.pesapal.requestRefund({
        confirmationCode: refund.payment.confirmationCode, amountMinor: refund.amountMinor,
        username: reviewer ? `${reviewer.firstName} ${reviewer.lastName} (${reviewer.email})` : reviewerId,
        remarks: dto.notes || refund.reason,
      });
      await this.prisma.refundRequest.update({ where: { id: refundId }, data: {
        status: RefundStatus.PROCESSING, submittedAt: new Date(), providerStatus: result.message || 'Refund request accepted by provider for processing',
      }});
      await this.prisma.auditEvent.create({ data: { actorUserId: reviewerId, action: 'REFUND_SENT_TO_PROVIDER', entityType: 'RefundRequest', entityId: refundId } });
      return { id: refundId, status: RefundStatus.PROCESSING, providerMessage: result.message };
    } catch (error) {
      await this.prisma.refundRequest.update({ where: { id: refundId }, data: { status: RefundStatus.FAILED, providerStatus: 'PROVIDER_REQUEST_FAILED' } });
      throw error;
    }
  }

  async requestSettlement(userId: string, organisationId: string, dto: RequestSettlementDto) {
    await this.requireFinanceMembership(userId, organisationId);
    const start = new Date(dto.periodStart), end = new Date(dto.periodEnd);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start || end.getTime() - start.getTime() > 90 * 24 * 60 * 60 * 1000) {
      throw new ConflictException('Settlement period must be valid and no longer than 90 days.');
    }
    return this.prisma.$transaction(async tx => {
      const orders = await tx.ticketOrder.findMany({
        where: {
          status: OrderStatus.PAID, currency: dto.currency as EventCurrency,
          paidAt: { gte: start, lt: end },
          event: { organisationId },
          settlementLine: null,
          OR: [{ refundRequest: null }, { refundRequest: { is: { status: { in: [RefundStatus.REJECTED, RefundStatus.FAILED] } } } }],
        },
        select: { id: true, totalMinor: true, commissionMinor: true, organiserNetMinor: true },
        orderBy: { paidAt: 'asc' },
      });
      if (!orders.length) throw new ConflictException('No unsettled paid ticket orders exist in this period.');
      const grossMinor = orders.reduce((sum, order) => sum + order.totalMinor, 0);
      const commissionMinor = orders.reduce((sum, order) => sum + order.commissionMinor, 0);
      const netPayableMinor = orders.reduce((sum, order) => sum + order.organiserNetMinor, 0);
      const batch = await tx.settlementBatch.create({ data: {
        organisationId, currency: dto.currency as EventCurrency, periodStart: start, periodEnd: end,
        grossMinor, commissionMinor, netPayableMinor, requestedByUserId: userId,
        lines: { create: orders.map(order => ({
          ticketOrderId: order.id, grossMinor: order.totalMinor,
          commissionMinor: order.commissionMinor, netMinor: order.organiserNetMinor,
        })) },
      }, include: { lines: true } });
      await tx.auditEvent.create({ data: { actorUserId: userId, action: 'SETTLEMENT_REQUESTED', entityType: 'SettlementBatch', entityId: batch.id } });
      return batch;
    });
  }

  async listOrganisationSettlements(userId: string, organisationId: string) {
    await this.requireFinanceMembership(userId, organisationId);
    return this.prisma.settlementBatch.findMany({ where: { organisationId }, orderBy: { createdAt: 'desc' }, include: { lines: true } });
  }

  async organisationSummary(userId: string, organisationId: string) {
    await this.requireFinanceMembership(userId, organisationId);
    const [salesByCurrency, validTickets, usedTickets, settlements] = await Promise.all([
      this.prisma.ticketOrder.groupBy({
        by: ['currency'],
        where: { event: { organisationId }, status: OrderStatus.PAID },
        _count: { id: true }, _sum: { totalMinor: true, commissionMinor: true, organiserNetMinor: true },
      }),
      this.prisma.ticket.count({ where: { event: { organisationId }, status: 'VALID' } }),
      this.prisma.ticket.count({ where: { event: { organisationId }, status: 'USED' } }),
      this.prisma.settlementBatch.findMany({ where: { organisationId }, select: { id: true, currency: true, netPayableMinor: true, status: true, createdAt: true } }),
    ]);
    return {
      paidOrders: salesByCurrency.reduce((sum, row) => sum + row._count.id, 0),
      salesByCurrency: salesByCurrency.map(row => ({
        currency: row.currency, paidOrders: row._count.id, grossSalesMinor: row._sum.totalMinor || 0,
        commissionMinor: row._sum.commissionMinor || 0, organiserNetMinor: row._sum.organiserNetMinor || 0,
      })),
      validTickets, usedTickets, settlements,
    };
  }

  async listPendingSettlements() {
    return this.prisma.settlementBatch.findMany({
      where: { status: { in: [SettlementStatus.REQUESTED, SettlementStatus.APPROVED] } },
      include: { organisation: { select: { id: true, displayName: true, countryCode: true } },
        requestedBy: { select: { id: true, email: true, firstName: true, lastName: true } }, lines: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async reviewSettlement(reviewerId: string, settlementId: string, dto: ReviewFinanceDto) {
    const next = dto.decision === 'APPROVE' ? SettlementStatus.APPROVED : SettlementStatus.REJECTED;
    await this.prisma.$transaction(async tx => {
      const changed = await tx.settlementBatch.updateMany({
        where: { id: settlementId, status: SettlementStatus.REQUESTED },
        data: { status: next, reviewedByUserId: reviewerId, reviewNotes: dto.notes || null },
      });
      if (changed.count !== 1) throw new ConflictException('Settlement not found or already reviewed.');
      if (next === SettlementStatus.REJECTED) await tx.settlementLine.deleteMany({ where: { settlementId } });
      await tx.auditEvent.create({ data: { actorUserId: reviewerId, action: dto.decision === 'APPROVE' ? 'SETTLEMENT_APPROVED' : 'SETTLEMENT_REJECTED', entityType: 'SettlementBatch', entityId: settlementId } });
    });
    return { id: settlementId, status: next };
  }

  async markSettlementPaid(reviewerId: string, settlementId: string, payoutReference: string) {
    return this.prisma.$transaction(async tx => {
      const batch = await tx.settlementBatch.findUnique({ where: { id: settlementId } });
      if (!batch || batch.status !== SettlementStatus.APPROVED) throw new ConflictException('Only approved settlements can be marked paid.');
      const changed = await tx.settlementBatch.updateMany({
        where: { id: settlementId, status: SettlementStatus.APPROVED },
        data: { status: SettlementStatus.PAID, payoutReference: payoutReference.trim(), paidAt: new Date(), reviewedByUserId: reviewerId },
      });
      if (changed.count !== 1) throw new ConflictException('Settlement status changed; refresh and try again.');
      await this.ledger.postSettlement(tx, { id: batch.id, organisationId: batch.organisationId, currency: batch.currency, netMinor: batch.netPayableMinor });
      await tx.auditEvent.create({ data: { actorUserId: reviewerId, action: 'SETTLEMENT_MARKED_PAID', entityType: 'SettlementBatch', entityId: settlementId } });
      return { id: settlementId, status: SettlementStatus.PAID, payoutReference, paidAt: new Date() };
    });
  }

  private async requireFinanceMembership(userId: string, organisationId: string) {
    const membership = await this.prisma.membership.findFirst({ where: { userId, organisationId, isActive: true } });
    if (!membership) throw new ForbiddenException('You do not have access to this organisation.');
    if (membership.role !== MembershipRole.OWNER && membership.role !== MembershipRole.ADMIN && membership.role !== MembershipRole.FINANCE) {
      throw new ForbiddenException('Finance permissions required.');
    }
  }
}
