import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { EventStatus, MembershipRole, OrganisationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { ReviewEventDto } from './dto/review-event.dto';

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, organisationId: string, dto: CreateEventDto) {
    const membership = await this.requireEventRole(userId, organisationId);
    const org = await this.prisma.organisation.findUnique({ where: { id: organisationId } });
    if (!org) throw new NotFoundException('Organisation not found.');
    if (org.status !== OrganisationStatus.VERIFIED) {
      throw new ForbiddenException('Organisation verification is required before creating events.');
    }

    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    this.validateDates(startsAt, endsAt);
    const slug = `${this.slugify(dto.title)}-${randomBytes(4).toString('hex')}`;
    const event = await this.prisma.event.create({
      data: {
        organisationId,
        createdByUserId: userId,
        title: dto.title.trim(),
        slug,
        description: dto.description.trim(),
        category: dto.category.trim(),
        venueName: dto.venueName.trim(),
        venueAddress: dto.venueAddress.trim(),
        city: dto.city.trim(),
        countryCode: (dto.countryCode || org.countryCode).toUpperCase(),
        startsAt,
        endsAt,
        timezone: dto.timezone || 'Africa/Nairobi',
        currency: dto.currency,
        coverImageKey: dto.coverImageKey || null,
      },
    });
    await this.audit(userId, 'EVENT_CREATED', event.id, { organisationId, role: membership.role });
    return event;
  }

  async listMine(userId: string, organisationId: string) {
    await this.requireEventRole(userId, organisationId);
    return this.prisma.event.findMany({ where: { organisationId }, orderBy: { startsAt: 'asc' } });
  }

  async getMine(userId: string, eventId: string) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundException('Event not found.');
    await this.requireEventRole(userId, event.organisationId);
    return event;
  }

  async submit(userId: string, eventId: string) {
    const event = await this.getMine(userId, eventId);
    if (event.status !== EventStatus.DRAFT && event.status !== EventStatus.REJECTED) {
      throw new ConflictException('Only draft or rejected events can be submitted.');
    }
    const changed = await this.prisma.event.updateMany({
      where: { id: eventId, status: event.status },
      data: { status: EventStatus.PENDING_APPROVAL, submittedAt: new Date(), reviewNotes: null },
    });
    if (changed.count !== 1) throw new ConflictException('Event state changed; reload and retry.');
    await this.audit(userId, 'EVENT_SUBMITTED_FOR_APPROVAL', eventId, {});
    return this.prisma.event.findUnique({ where: { id: eventId } });
  }

  // This method is exposed only through EventsAdminController, protected by PlatformAdminGuard.
  async publish(adminUserId: string, eventId: string) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundException('Event not found.');
    if (event.status !== EventStatus.APPROVED) {
      throw new ConflictException('Only approved events can be published.');
    }

    const publishedAt = new Date();
    const changed = await this.prisma.event.updateMany({
      where: { id: eventId, status: EventStatus.APPROVED },
      data: { status: EventStatus.PUBLISHED, publishedAt },
    });
    if (changed.count !== 1) throw new ConflictException('Event state changed; reload and retry.');
    await this.audit(adminUserId, 'EVENT_PUBLISHED_BY_PLATFORM_ADMIN', eventId, {});
    return this.prisma.event.findUnique({ where: { id: eventId } });
  }

  async publicUpcoming(city?: string) {
    return this.prisma.event.findMany({
      where: {
        status: EventStatus.PUBLISHED,
        startsAt: { gte: new Date() },
        ...(city ? { city: { equals: city, mode: 'insensitive' as const } } : {}),
      },
      select: {
        id: true, title: true, slug: true, description: true, category: true,
        venueName: true, venueAddress: true, city: true, countryCode: true,
        startsAt: true, endsAt: true, timezone: true, currency: true,
        coverImageKey: true, organisation: { select: { displayName: true } },
      },
      orderBy: { startsAt: 'asc' },
      take: 100,
    });
  }

  async pendingForAdmin() {
    return this.prisma.event.findMany({
      where: { status: { in: [EventStatus.PENDING_APPROVAL, EventStatus.APPROVED] } },
      include: {
        organisation: { select: { id: true, displayName: true, status: true } },
        createdBy: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
      orderBy: { submittedAt: 'asc' },
    });
  }

  async review(reviewerId: string, eventId: string, dto: ReviewEventDto) {
    const next = dto.decision === 'APPROVED' ? EventStatus.APPROVED : EventStatus.REJECTED;
    return this.prisma.$transaction(async (tx) => {
      const changed = await tx.event.updateMany({
        where: { id: eventId, status: EventStatus.PENDING_APPROVAL },
        data: {
          status: next,
          reviewedByUserId: reviewerId,
          reviewedAt: new Date(),
          reviewNotes: dto.notes || null,
        },
      });
      if (changed.count !== 1) {
        throw new ConflictException('Event is not pending review or has already been reviewed.');
      }
      await tx.auditEvent.create({
        data: {
          actorUserId: reviewerId,
          action: `EVENT_${dto.decision}`,
          entityType: 'Event',
          entityId: eventId,
          metadata: { notes: dto.notes || null },
        },
      });
      return tx.event.findUnique({ where: { id: eventId } });
    });
  }

  private async requireEventRole(userId: string, organisationId: string) {
    const membership = await this.prisma.membership.findFirst({
      where: { userId, organisationId, isActive: true },
    });
    if (
      !membership ||
      (membership.role !== MembershipRole.OWNER &&
        membership.role !== MembershipRole.ADMIN &&
        membership.role !== MembershipRole.EVENT_MANAGER)
    ) {
      throw new ForbiddenException('Active event-manager membership required.');
    }
    return membership;
  }

  private validateDates(start: Date, end: Date) {
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start || start <= new Date()) {
      throw new ConflictException('Event must have a valid future start and an end after its start.');
    }
  }

  private slugify(value: string) {
    return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 180) || 'event';
  }

  private async audit(actorUserId: string, action: string, entityId: string, metadata: object) {
    await this.prisma.auditEvent.create({
      data: { actorUserId, action, entityType: 'Event', entityId, metadata },
    });
  }
}
