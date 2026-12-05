import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  listPublished() {
    return this.prisma.event.findMany({
      where: { status: { in: [EventStatus.PUBLISHED, EventStatus.SOLD_OUT] } },
      include: { venue: true, artists: { include: { artist: true }, orderBy: { position: 'asc' } }, ticketTypes: { where: { isActive: true } } },
      orderBy: { startsAt: 'asc' },
    });
  }

  async createDraft(dto: CreateEventDto, creatorId: string) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (endsAt <= startsAt) throw new BadRequestException('Event end must be after event start');

    const venue = await this.prisma.venue.findUnique({ where: { id: dto.venueId } });
    if (!venue) throw new NotFoundException('Venue not found');

    return this.prisma.event.create({
      data: {
        title: dto.title.trim(),
        slug: dto.slug.trim().toLowerCase(),
        description: dto.description.trim(),
        startsAt,
        endsAt,
        venueId: dto.venueId,
        creatorId,
        coverImage: dto.coverImage,
        status: EventStatus.DRAFT,
      },
      include: { venue: true },
    });
  }

  async publish(id: string) {
    const event = await this.prisma.event.findUnique({ where: { id }, include: { ticketTypes: true } });
    if (!event) throw new NotFoundException('Event not found');
    if (event.endsAt <= event.startsAt) throw new BadRequestException('Event dates are invalid');
    if (event.ticketTypes.length === 0) throw new BadRequestException('Add at least one ticket type before publishing');

    return this.prisma.event.update({
      where: { id },
      data: { status: EventStatus.PUBLISHED, publishedAt: new Date() },
      include: { venue: true, ticketTypes: true },
    });
  }
}
