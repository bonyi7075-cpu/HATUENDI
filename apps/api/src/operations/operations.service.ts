import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EventStaffRole, EventStaffStatus, IncidentSeverity, IncidentStatus, MembershipRole, ReadinessCategory, ReadinessStatus, RunOfShowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReadinessTaskDto, UpdateReadinessTaskDto } from './dto/readiness.dto';
import { CreateRunOfShowItemDto, UpdateRunOfShowItemDto } from './dto/run-of-show.dto';
import { AssignEventStaffDto } from './dto/staff.dto';
import { CreateIncidentDto, UpdateIncidentDto } from './dto/incident.dto';
import { CreateEventZoneDto } from './dto/zone.dto';

@Injectable()
export class OperationsService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(userId: string, eventId: string) {
    const event = await this.requireManager(userId, eventId);
    const [requiredTasks, completedTasks, openIncidents, criticalIncidents, issuedTickets, usedTickets, staffCount] = await Promise.all([
      this.prisma.eventReadinessTask.count({ where: { eventId, isRequired: true } }),
      this.prisma.eventReadinessTask.count({ where: { eventId, isRequired: true, status: ReadinessStatus.COMPLETE } }),
      this.prisma.eventIncident.count({ where: { eventId, status: { in: [IncidentStatus.OPEN, IncidentStatus.ACKNOWLEDGED] } } }),
      this.prisma.eventIncident.count({ where: { eventId, severity: { in: [IncidentSeverity.HIGH, IncidentSeverity.CRITICAL] }, status: { not: IncidentStatus.RESOLVED } } }),
      this.prisma.ticket.count({ where: { eventId, status: { in: ['VALID', 'USED'] } } }),
      this.prisma.ticket.count({ where: { eventId, status: 'USED' } }),
      this.prisma.eventStaffAssignment.count({ where: { eventId, status: EventStaffStatus.ACTIVE } }),
    ]);
    return {
      event: { id: event.id, title: event.title, status: event.status, startsAt: event.startsAt, endsAt: event.endsAt, venue: event.venue },
      readiness: { requiredTasks, completedTasks, completionPercent: requiredTasks ? Math.round(completedTasks / requiredTasks * 100) : 100 },
      incidents: { open: openIncidents, highPriority: criticalIncidents },
      attendance: { issuedTickets, checkedIn: usedTickets, remaining: Math.max(0, issuedTickets - usedTickets) },
      activeStaff: staffCount,
    };
  }

  async listTasks(userId: string, eventId: string) {
    await this.requireEventAccess(userId, eventId);
    return this.prisma.eventReadinessTask.findMany({
      where: { eventId }, include: { assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        completedBy: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: [{ isRequired: 'desc' }, { dueAt: 'asc' }],
    });
  }

  async createTask(userId: string, eventId: string, dto: CreateReadinessTaskDto) {
    const event = await this.requireManager(userId, eventId);
    if (dto.assignedToUserId) await this.requireOrgMember(dto.assignedToUserId, event.organisationId);
    const task = await this.prisma.eventReadinessTask.create({ data: {
      eventId, category: dto.category as ReadinessCategory, title: dto.title.trim(), description: dto.description,
      isRequired: dto.isRequired ?? true, dueAt: dto.dueAt ? new Date(dto.dueAt) : null,
      assignedToUserId: dto.assignedToUserId || null, createdByUserId: userId,
    }});
    await this.audit(userId, 'EVENT_READINESS_TASK_CREATED', 'EventReadinessTask', task.id);
    return task;
  }

  async updateTask(userId: string, eventId: string, taskId: string, dto: UpdateReadinessTaskDto) {
    const event = await this.requireManager(userId, eventId);
    const task = await this.prisma.eventReadinessTask.findFirst({ where: { id: taskId, eventId } });
    if (!task) throw new NotFoundException('Readiness task not found.');
    const status = dto.status as ReadinessStatus;
    const updated = await this.prisma.eventReadinessTask.update({ where: { id: taskId }, data: {
      status, completedAt: status === ReadinessStatus.COMPLETE ? new Date() : null,
      completedByUserId: status === ReadinessStatus.COMPLETE ? userId : null,
    }});
    await this.audit(userId, 'EVENT_READINESS_TASK_UPDATED', 'EventReadinessTask', taskId);
    return updated;
  }

  async listRunOfShow(userId: string, eventId: string) {
    await this.requireEventAccess(userId, eventId);
    return this.prisma.runOfShowItem.findMany({ where: { eventId }, include: { assignedTo: { select: { id: true, firstName: true, lastName: true } } }, orderBy: [{ startsAt: 'asc' }, { sequence: 'asc' }] });
  }

  async createRunOfShowItem(userId: string, eventId: string, dto: CreateRunOfShowItemDto) {
    const event = await this.requireManager(userId, eventId);
    const startsAt = new Date(dto.startsAt), endsAt = new Date(dto.endsAt);
    if (endsAt <= startsAt || startsAt < event.startsAt || endsAt > event.endsAt) throw new ConflictException('Run-of-show item must fit within the event window and end after it starts.');
    if (dto.assignedToUserId) await this.requireOrgMember(dto.assignedToUserId, event.organisationId);
    const item = await this.prisma.runOfShowItem.create({ data: {
      eventId, sequence: dto.sequence, title: dto.title.trim(), description: dto.description,
      startsAt, endsAt, assignedToUserId: dto.assignedToUserId || null, createdByUserId: userId,
    }});
    await this.audit(userId, 'RUN_OF_SHOW_ITEM_CREATED', 'RunOfShowItem', item.id);
    return item;
  }

  async updateRunOfShowItem(userId: string, eventId: string, itemId: string, dto: UpdateRunOfShowItemDto) {
    await this.requireManager(userId, eventId);
    const item = await this.prisma.runOfShowItem.findFirst({ where: { id: itemId, eventId } });
    if (!item) throw new NotFoundException('Run-of-show item not found.');
    return this.prisma.runOfShowItem.update({ where: { id: itemId }, data: { status: dto.status as RunOfShowStatus } });
  }

  async assignStaff(userId: string, eventId: string, dto: AssignEventStaffDto) {
    const event = await this.requireManager(userId, eventId);
    await this.requireOrgMember(dto.userId, event.organisationId);
    const assignment = await this.prisma.eventStaffAssignment.upsert({
      where: { eventId_userId_role: { eventId, userId: dto.userId, role: dto.role as EventStaffRole } },
      create: { eventId, userId: dto.userId, role: dto.role as EventStaffRole, zoneName: dto.zoneName, assignedByUserId: userId },
      update: { zoneName: dto.zoneName, status: EventStaffStatus.ACTIVE, assignedByUserId: userId },
      include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } },
    });
    await this.audit(userId, 'EVENT_STAFF_ASSIGNED', 'EventStaffAssignment', assignment.id);
    return assignment;
  }

  async revokeStaff(userId: string, eventId: string, assignmentId: string) {
    await this.requireManager(userId, eventId);
    const changed = await this.prisma.eventStaffAssignment.updateMany({
      where: { id: assignmentId, eventId, status: EventStaffStatus.ACTIVE },
      data: { status: EventStaffStatus.REVOKED },
    });
    if (changed.count !== 1) throw new NotFoundException('Active event staff assignment not found.');
    await this.audit(userId, 'EVENT_STAFF_REVOKED', 'EventStaffAssignment', assignmentId);
    return { id: assignmentId, status: EventStaffStatus.REVOKED };
  }

  async listStaff(userId: string, eventId: string) {
    await this.requireManager(userId, eventId);
    return this.prisma.eventStaffAssignment.findMany({ where: { eventId, status: EventStaffStatus.ACTIVE },
      include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } }, orderBy: { role: 'asc' } });
  }

  async reportIncident(userId: string, eventId: string, dto: CreateIncidentDto) {
    const event = await this.requireEventAccess(userId, eventId);
    if (dto.assignedToUserId) await this.requireOrgMember(dto.assignedToUserId, event.organisationId);
    const severity = dto.severity as IncidentSeverity;
    const incident = await this.prisma.eventIncident.create({ data: {
      eventId, reportedByUserId: userId, assignedToUserId: dto.assignedToUserId || null,
      category: dto.category.trim(), severity, summary: dto.summary.trim(), description: dto.description.trim(),
      location: dto.location?.trim() || null,
      escalationRequired: severity === IncidentSeverity.HIGH || severity === IncidentSeverity.CRITICAL,
    }});
    await this.audit(userId, 'EVENT_INCIDENT_REPORTED', 'EventIncident', incident.id);
    return incident;
  }

  async listIncidents(userId: string, eventId: string) {
    const event = await this.requireEventAccess(userId, eventId);
    const manager = await this.isManager(userId, event.organisationId);
    const assignment = await this.prisma.eventStaffAssignment.findFirst({
      where: { eventId, userId, status: EventStaffStatus.ACTIVE, role: { in: [EventStaffRole.SAFETY_LEAD, EventStaffRole.EVENT_OPERATIONS, EventStaffRole.MEDICAL_LEAD, EventStaffRole.SECURITY_LEAD] } },
    });
    const incidentWhere = manager || assignment
      ? { eventId }
      : { eventId, OR: [{ reportedByUserId: userId }, { assignedToUserId: userId }] };
    return this.prisma.eventIncident.findMany({
      where: incidentWhere,
      include: { reportedBy: { select: { id: true, firstName: true, lastName: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async updateIncident(userId: string, eventId: string, incidentId: string, dto: UpdateIncidentDto) {
    const event = await this.requireEventAccess(userId, eventId);
    const incident = await this.prisma.eventIncident.findFirst({ where: { id: incidentId, eventId } });
    if (!incident) throw new NotFoundException('Incident not found.');
    const isManager = await this.isManager(userId, event.organisationId);
    if (!isManager && incident.assignedToUserId !== userId) throw new ForbiddenException('Only event managers or the assigned responder can update this incident.');
    if (dto.assignedToUserId) await this.requireOrgMember(dto.assignedToUserId, event.organisationId);
    const status = dto.status as IncidentStatus;
    const updated = await this.prisma.eventIncident.update({ where: { id: incidentId }, data: {
      status, actionTaken: dto.actionTaken, assignedToUserId: dto.assignedToUserId || incident.assignedToUserId,
      acknowledgedAt: status === IncidentStatus.ACKNOWLEDGED ? new Date() : incident.acknowledgedAt,
      resolvedAt: status === IncidentStatus.RESOLVED ? new Date() : null,
    }});
    await this.audit(userId, 'EVENT_INCIDENT_UPDATED', 'EventIncident', incidentId);
    return updated;
  }

  async createZone(userId: string, eventId: string, dto: CreateEventZoneDto) {
    const event = await this.requireManager(userId, eventId);
    const existing = await this.prisma.eventZone.aggregate({ where: { eventId }, _sum: { capacity: true } });
    const venueCapacity = event.venue.capacity;
    if (venueCapacity && (existing._sum.capacity || 0) + dto.capacity > venueCapacity) {
      throw new ConflictException('Combined zone capacity cannot exceed venue capacity.');
    }
    const zone = await this.prisma.eventZone.create({ data: { eventId, name: dto.name.trim(), capacity: dto.capacity, description: dto.description } });
    await this.audit(userId, 'EVENT_ZONE_CREATED', 'EventZone', zone.id);
    return zone;
  }

  async listZones(userId: string, eventId: string) {
    await this.requireEventAccess(userId, eventId);
    return this.prisma.eventZone.findMany({ where: { eventId }, orderBy: { name: 'asc' } });
  }

  private async requireManager(userId: string, eventId: string) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId }, include: { venue: true } });
    if (!event) throw new NotFoundException('Event not found.');
    const membership = await this.requireOrgMember(userId, event.organisationId);
    if (membership.role !== MembershipRole.OWNER && membership.role !== MembershipRole.ADMIN && membership.role !== MembershipRole.EVENT_MANAGER) {
      throw new ForbiddenException('Event operations permissions required.');
    }
    return event;
  }

  private async requireEventAccess(userId: string, eventId: string) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId }, include: { venue: true } });
    if (!event) throw new NotFoundException('Event not found.');
    const membership = await this.prisma.membership.findFirst({ where: { userId, organisationId: event.organisationId, isActive: true } });
    const assignment = await this.prisma.eventStaffAssignment.findFirst({ where: { eventId, userId, status: EventStaffStatus.ACTIVE } });
    if (!membership && !assignment) throw new ForbiddenException('You are not assigned to this event.');
    return event;
  }

  private async requireOrgMember(userId: string, organisationId: string) {
    const membership = await this.prisma.membership.findFirst({ where: { userId, organisationId, isActive: true } });
    if (!membership) throw new ForbiddenException('User must have an active organisation membership.');
    return membership;
  }

  private async isManager(userId: string, organisationId: string) {
    const membership = await this.prisma.membership.findFirst({ where: { userId, organisationId, isActive: true } });
    return !!membership && (membership.role === MembershipRole.OWNER || membership.role === MembershipRole.ADMIN || membership.role === MembershipRole.EVENT_MANAGER);
  }

  private async audit(actorUserId: string, action: string, entityType: string, entityId: string) {
    await this.prisma.auditEvent.create({ data: { actorUserId, action, entityType, entityId } });
  }
}
