import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { EventStatus, MembershipRole, OrganisationStatus, PaymentStatus, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrganisationDto } from './dto/create-organisation.dto';
import { SubmitVerificationDto } from './dto/submit-verification.dto';
import { ReviewVerificationDto } from './dto/review-verification.dto';

@Injectable()
export class OrganisationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateOrganisationDto) {
    const slugBase = this.slugify(dto.displayName);
    const slug = `${slugBase}-${randomBytes(3).toString('hex')}`;
    return this.prisma.$transaction(async (tx) => {
      const organisation = await tx.organisation.create({
        data: {
          legalName: dto.legalName.trim(),
          displayName: dto.displayName.trim(),
          slug,
          registrationNumber: dto.registrationNumber?.trim() || null,
          countryCode: (dto.countryCode || 'KE').toUpperCase(),
          status: OrganisationStatus.PENDING_VERIFICATION,
        },
      });
      await tx.membership.create({
        data: { userId, organisationId: organisation.id, role: MembershipRole.OWNER },
      });
      await tx.auditEvent.create({
        data: { actorUserId: userId, action: 'ORGANISATION_CREATED', entityType: 'Organisation', entityId: organisation.id },
      });
      return organisation;
    });
  }

  async listMine(userId: string) {
    return this.prisma.organisation.findMany({
      where: { memberships: { some: { userId, isActive: true } } },
      include: { memberships: { where: { userId, isActive: true }, select: { role: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async dashboard(userId: string, organisationId: string) {
    const membership = await this.requireMembership(userId, organisationId);
    const organisation = await this.prisma.organisation.findUnique({
      where: { id: organisationId },
      select: { id: true, displayName: true, status: true, countryCode: true },
    });
    if (!organisation) throw new NotFoundException('Organisation not found.');

    const [events, paidPayments] = await Promise.all([
      this.prisma.event.findMany({
        where: { organisationId },
        select: {
          id: true, title: true, status: true, startsAt: true, endsAt: true,
          city: true, currency: true,
          ticketCategories: {
            select: { id: true, name: true, totalQuantity: true, availableQuantity: true, isActive: true },
          },
        },
        orderBy: { startsAt: 'asc' },
      }),
      this.prisma.payment.findMany({
        where: {
          status: PaymentStatus.SUCCESSFUL,
          order: { items: { some: { category: { event: { organisationId } } } } },
        },
        select: {
          amountMinor: true, platformFeeMinor: true, organiserNetMinor: true, currency: true,
          order: {
            select: {
              items: { select: { lineTotalMinor: true, category: { select: { eventId: true } } } },
              tickets: { select: { category: { select: { eventId: true } } } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const totals = {
      KES: { grossMinor: 0, platformCommissionMinor: 0, organiserNetMinor: 0, paidOrders: 0 },
      USD: { grossMinor: 0, platformCommissionMinor: 0, organiserNetMinor: 0, paidOrders: 0 },
    };
    const eventSales = new Map<string, { grossMinor: number; ticketsSold: number; paidOrders: number }>();
    for (const payment of paidPayments) {
      const bucket = totals[payment.currency];
      bucket.grossMinor += payment.amountMinor;
      bucket.platformCommissionMinor += payment.platformFeeMinor;
      bucket.organiserNetMinor += payment.organiserNetMinor;
      bucket.paidOrders += 1;
      const eventIds = new Set(payment.order.items.map((item) => item.category.eventId));
      for (const eventId of eventIds) {
        const current = eventSales.get(eventId) || { grossMinor: 0, ticketsSold: 0, paidOrders: 0 };
        current.grossMinor += payment.order.items
          .filter((item) => item.category.eventId === eventId)
          .reduce((sum, item) => sum + item.lineTotalMinor, 0);
        current.ticketsSold += payment.order.tickets
          .filter((ticket) => ticket.category.eventId === eventId).length;
        current.paidOrders += 1;
        eventSales.set(eventId, current);
      }
    }

    return {
      organisation,
      membershipRole: membership.role,
      eventCounts: {
        total: events.length,
        drafts: events.filter((event) => event.status === EventStatus.DRAFT).length,
        awaitingApproval: events.filter((event) => event.status === EventStatus.PENDING_APPROVAL).length,
        approved: events.filter((event) => event.status === EventStatus.APPROVED).length,
        published: events.filter((event) => event.status === EventStatus.PUBLISHED).length,
        rejected: events.filter((event) => event.status === EventStatus.REJECTED).length,
      },
      salesByCurrency: totals,
      events: events.map((event) => ({
        ...event,
        inventory: {
          total: event.ticketCategories.reduce((sum, category) => sum + category.totalQuantity, 0),
          available: event.ticketCategories.reduce((sum, category) => sum + category.availableQuantity, 0),
          soldOrReserved: event.ticketCategories.reduce((sum, category) => sum + category.totalQuantity - category.availableQuantity, 0),
        },
        sales: eventSales.get(event.id) || { grossMinor: 0, ticketsSold: 0, paidOrders: 0 },
      })),
    };
  }

  async getMine(userId: string, organisationId: string) {
    await this.requireMembership(userId, organisationId);
    return this.prisma.organisation.findUnique({
      where: { id: organisationId },
      include: { verificationCases: { orderBy: { submittedAt: 'desc' }, take: 5, select: {
        id: true, status: true, submittedAt: true, reviewedAt: true, reviewNotes: true,
      } } },
    });
  }

  async submitVerification(userId: string, organisationId: string, dto: SubmitVerificationDto) {
    const membership = await this.requireMembership(userId, organisationId);
    if (membership.role !== MembershipRole.OWNER && membership.role !== MembershipRole.ADMIN) {
      throw new ForbiddenException('Only organisation owners and administrators can submit verification.');
    }
    const organisation = await this.prisma.organisation.findUnique({ where: { id: organisationId } });
    if (!organisation) throw new NotFoundException('Organisation not found.');
    if (organisation.status === OrganisationStatus.VERIFIED) throw new ConflictException('Organisation is already verified.');
    if (organisation.status === OrganisationStatus.SUSPENDED) throw new ForbiddenException('This organisation is suspended.');
    const pending = await this.prisma.organisationVerification.findFirst({
      where: { organisationId, status: VerificationStatus.PENDING },
    });
    if (pending) throw new ConflictException('A verification submission is already awaiting review.');

    return this.prisma.$transaction(async (tx) => {
      const submission = await tx.organisationVerification.create({
        data: {
          organisationId, submittedByUserId: userId,
          registrationDocument: dto.registrationDocumentKey,
          supportingDocuments: dto.supportingDocumentKeys || [],
        },
      });
      await tx.organisation.update({
        where: { id: organisationId },
        data: { status: OrganisationStatus.PENDING_VERIFICATION },
      });
      await tx.auditEvent.create({
        data: { actorUserId: userId, action: 'ORGANISATION_VERIFICATION_SUBMITTED', entityType: 'OrganisationVerification', entityId: submission.id },
      });
      return { id: submission.id, status: submission.status, submittedAt: submission.submittedAt };
    });
  }

  async listPending() {
    return this.prisma.organisationVerification.findMany({
      where: { status: VerificationStatus.PENDING },
      include: { organisation: { select: { id: true, legalName: true, displayName: true, countryCode: true, registrationNumber: true } },
        submittedBy: { select: { id: true, email: true, firstName: true, lastName: true } } },
      orderBy: { submittedAt: 'asc' },
    });
  }

  async review(reviewerId: string, verificationId: string, dto: ReviewVerificationDto) {
    const submission = await this.prisma.organisationVerification.findUnique({ where: { id: verificationId } });
    if (!submission) throw new NotFoundException('Verification submission not found.');
    if (submission.status !== VerificationStatus.PENDING) throw new ConflictException('This submission has already been reviewed.');
    const nextStatus = dto.decision === 'APPROVED' ? VerificationStatus.APPROVED : VerificationStatus.REJECTED;
    const nextOrganisationStatus = dto.decision === 'APPROVED' ? OrganisationStatus.VERIFIED : OrganisationStatus.REJECTED;

    return this.prisma.$transaction(async (tx) => {
      const claimed = await tx.organisationVerification.updateMany({
        where: { id: verificationId, status: VerificationStatus.PENDING },
        data: { status: nextStatus, reviewedByUserId: reviewerId, reviewedAt: new Date(), reviewNotes: dto.notes || null },
      });
      if (claimed.count !== 1) throw new ConflictException('This submission has already been reviewed.');
      await tx.organisation.update({
        where: { id: submission.organisationId },
        data: { status: nextOrganisationStatus },
      });
      await tx.auditEvent.create({
        data: { actorUserId: reviewerId, action: `ORGANISATION_VERIFICATION_${dto.decision}`, entityType: 'OrganisationVerification', entityId: verificationId,
          metadata: { organisationId: submission.organisationId, notes: dto.notes || null } },
      });
      return { id: verificationId, status: nextStatus, organisationStatus: nextOrganisationStatus };
    });
  }

  async setPaymentSubaccount(actorUserId: string, organisationId: string, subaccountId: string) {
    const organisation = await this.prisma.organisation.findUnique({ where: { id: organisationId } });
    if (!organisation) throw new NotFoundException('Organisation not found.');
    if (organisation.status !== OrganisationStatus.VERIFIED) throw new ForbiddenException('Only verified organisations can receive payments.');
    await this.prisma.organisation.update({ where: { id: organisationId }, data: { paymentSubaccountId: subaccountId.trim() } });
    await this.prisma.auditEvent.create({ data: { actorUserId, action: 'ORGANISATION_PAYOUT_SUBACCOUNT_CONFIGURED', entityType: 'Organisation', entityId: organisationId } });
    return { organisationId, paymentSubaccountConfigured: true };
  }

  private async requireMembership(userId: string, organisationId: string) {
    const membership = await this.prisma.membership.findFirst({
      where: { userId, organisationId, isActive: true },
    });
    if (!membership) throw new ForbiddenException('You do not have access to this organisation.');
    return membership;
  }

  private slugify(value: string): string {
    return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 160) || 'organisation';
  }
}
