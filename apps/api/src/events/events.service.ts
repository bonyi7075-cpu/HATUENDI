import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { EventStatus, MembershipRole, OrganisationStatus, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { ReviewEventDto } from './dto/review-event.dto';

const eventInclude = {
  venue: true,
  artists: { include: { artist: true }, orderBy: { position: 'asc' as const } },
  ticketTypes: { where: { isActive: true }, orderBy: { priceMinor: 'asc' as const } },
  organisation: { select: { id: true, displayName: true, slug: true, status: true } },
};

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, organisationId: string, dto: CreateEventDto) {
    await this.requireEventManager(userId, organisationId);
    const startsAt = new Date(dto.startsAt), endsAt = new Date(dto.endsAt);
    if (startsAt <= new Date() || endsAt <= startsAt) throw new ConflictException('Event dates must be in the future and end after they start.');
    if (dto.ticketTypes.some(t => t.salesStartAt && t.salesEndAt && new Date(t.salesEndAt) <= new Date(t.salesStartAt))) {
      throw new ConflictException('Ticket sales must end after they start.');
    }
    const slug = `${this.slugify(dto.title)}-${randomBytes(4).toString('hex')}`;
    return this.prisma.$transaction(async tx => {
      const venue = await tx.venue.create({ data: {
        name: dto.venue.name.trim(), address: dto.venue.address.trim(), city: dto.venue.city.trim(),
        countryCode: (dto.venue.countryCode || 'KE').toUpperCase(), capacity: dto.venue.capacity,
      }});
      const event = await tx.event.create({ data: {
        organisationId, venueId: venue.id, title: dto.title.trim(), slug, description: dto.description.trim(),
        startsAt, endsAt, timezone: dto.timezone || 'Africa/Nairobi', ageRestriction: dto.ageRestriction,
        currency: dto.currency,
        ticketTypes: { create: dto.ticketTypes.map(t => ({
          name: t.name.trim(), description: t.description, priceMinor: t.priceMinor,
          quantity: t.quantity, maxPerOrder: t.maxPerOrder || 10,
          salesStartAt: t.salesStartAt ? new Date(t.salesStartAt) : null,
          salesEndAt: t.salesEndAt ? new Date(t.salesEndAt) : null,
        })) },
      }});
      for (const [position, artistInput] of dto.artists.entries()) {
        const artist = await tx.artist.upsert({
          where: { name: artistInput.name.trim() },
          create: { name: artistInput.name.trim() },
          update: {},
        });
        await tx.eventArtist.create({ data: { eventId: event.id, artistId: artist.id, position } });
      }
      await tx.auditEvent.create({ data: {
        actorUserId: userId, action: 'EVENT_DRAFT_CREATED', entityType: 'Event', entityId: event.id,
        metadata: { organisationId, currency: dto.currency },
      }});
      return tx.event.findUnique({ where: { id: event.id }, include: eventInclude });
    });
  }

  async listOrganisation(userId: string, organisationId: string) {
    await this.requireMembership(userId, organisationId);
    return this.prisma.event.findMany({ where: { organisationId }, include: eventInclude, orderBy: { createdAt: 'desc' } });
  }

  async update(userId: string, eventId: string, dto: UpdateEventDto) {
    const event = await this.requireEventAccess(userId, eventId);
    if (event.status !== EventStatus.DRAFT && event.status !== EventStatus.REJECTED) throw new ConflictException('Only draft or rejected events can be edited.');
    const startsAt = dto.startsAt ? new Date(dto.startsAt) : event.startsAt;
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : event.endsAt;
    if (endsAt <= startsAt) throw new ConflictException('Event must end after it starts.');
    await this.prisma.event.update({ where: { id: eventId }, data: {
      ...dto, startsAt, endsAt, status: EventStatus.DRAFT, reviewNotes: null, submittedAt: null,
    }});
    return this.prisma.event.findUnique({ where: { id: eventId }, include: eventInclude });
  }

  async submit(userId: string, eventId: string) {
    const event = await this.requireEventAccess(userId, eventId);
    if (event.status !== EventStatus.DRAFT && event.status !== EventStatus.REJECTED) throw new ConflictException('Only draft or rejected events can be submitted.');
    const ticketCount = await this.prisma.ticketType.count({ where: { eventId, isActive: true } });
    if (ticketCount < 1) throw new ConflictException('Add at least one ticket category before submitting.');
    const result = await this.prisma.event.updateMany({
      where: { id: eventId, status: { in: [EventStatus.DRAFT, EventStatus.REJECTED] } },
      data: { status: EventStatus.SUBMITTED, submittedAt: new Date(), reviewNotes: null },
    });
    if (result.count !== 1) throw new ConflictException('Event status changed; refresh and try again.');
    await this.audit(userId, 'EVENT_SUBMITTED_FOR_REVIEW', eventId);
    return { id: eventId, status: EventStatus.SUBMITTED };
  }

  async listPending() {
    return this.prisma.event.findMany({ where: { status: { in: [EventStatus.SUBMITTED, EventStatus.APPROVED] } }, include: eventInclude, orderBy: { submittedAt: 'asc' } });
  }

  async review(reviewerId: string, eventId: string, dto: ReviewEventDto) {
    const status = dto.decision === 'APPROVED' ? EventStatus.APPROVED : EventStatus.REJECTED;
    const changed = await this.prisma.event.updateMany({
      where: { id: eventId, status: EventStatus.SUBMITTED },
      data: { status, reviewedAt: new Date(), reviewedById: reviewerId, reviewNotes: dto.notes || null },
    });
    if (changed.count !== 1) throw new ConflictException('Event not found or no longer awaiting review.');
    await this.audit(reviewerId, `EVENT_${dto.decision}`, eventId);
    return { id: eventId, status, reviewNotes: dto.notes || null };
  }

  async publish(adminId: string, eventId: string) {
    const changed = await this.prisma.event.updateMany({
      where: { id: eventId, status: EventStatus.APPROVED },
      data: { status: EventStatus.PUBLISHED, publishedAt: new Date() },
    });
    if (changed.count !== 1) throw new ConflictException('Only an approved event can be published.');
    await this.audit(adminId, 'EVENT_PUBLISHED', eventId);
    return this.prisma.event.findUnique({ where: { id: eventId }, include: eventInclude });
  }

  async publicList(city?: string) {
    return this.prisma.event.findMany({
      where: { status: EventStatus.PUBLISHED, startsAt: { gte: new Date() }, ...(city ? { venue: { city: { equals: city, mode: 'insensitive' as const } } } : {}) },
      include: { venue: true, artists: { include: { artist: true }, orderBy: { position: 'asc' } },
        ticketTypes: { where: { isActive: true }, orderBy: { priceMinor: 'asc' } },
        organisation: { select: { displayName: true, slug: true } } },
      orderBy: { startsAt: 'asc' },
    });
  }

  async publicDetail(slug: string) {
    const event = await this.prisma.event.findFirst({ where: { slug, status: EventStatus.PUBLISHED }, include: eventInclude });
    if (!event) throw new NotFoundException('Event not found.');
    return event;
  }

  private async requireMembership(userId: string, organisationId: string) {
    const membership = await this.prisma.membership.findFirst({ where: { userId, organisationId, isActive: true } });
    if (!membership) throw new ForbiddenException('You do not have access to this organisation.');
    return membership;
  }
  private async requireEventManager(userId: string, organisationId: string) {
    const membership = await this.requireMembership(userId, organisationId);
    if (membership.role !== MembershipRole.OWNER && membership.role !== MembershipRole.ADMIN && membership.role !== MembershipRole.EVENT_MANAGER) {
      throw new ForbiddenException('Event manager permissions required.');
    }
    const org = await this.prisma.organisation.findUnique({ where: { id: organisationId } });
    if (!org) throw new NotFoundException('Organisation not found.');
    if (org.status !== OrganisationStatus.VERIFIED) throw new ForbiddenException('Organisation must be verified before creating events.');
  }
  private async requireEventAccess(userId: string, eventId: string) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundException('Event not found.');
    await this.requireEventManager(userId, event.organisationId);
    return event;
  }
  private async audit(actorUserId: string, action: string, eventId: string) {
    await this.prisma.auditEvent.create({ data: { actorUserId, action, entityType: 'Event', entityId: eventId } });
  }
  private slugify(value: string) {
    return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 180) || 'event';
  }
}
