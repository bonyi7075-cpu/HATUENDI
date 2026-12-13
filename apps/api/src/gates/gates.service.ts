import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { EventStatus, MembershipRole, TicketStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GatesService {
 constructor(private readonly prisma:PrismaService){}
 async checkIn(userId:string,eventId:string,ticketCode:string){
  const ticket=await this.prisma.ticket.findFirst({where:{qrTokenHash:createHash('sha256').update(ticketCode).digest('hex')},include:{category:{include:{event:{include:{organisation:true}}}},order:true}});
  if(!ticket||ticket.category.eventId!==eventId) throw new NotFoundException('Ticket is not valid for this event.');
  const event=ticket.category.event;
  if(event.status!==EventStatus.PUBLISHED) throw new ConflictException('Event is not active for admission.');
  const membership=await this.prisma.membership.findFirst({where:{userId,organisationId:event.organisationId,isActive:true}});
  if(!membership||(membership.role!==MembershipRole.OWNER&&membership.role!==MembershipRole.ADMIN&&membership.role!==MembershipRole.EVENT_MANAGER&&membership.role!==MembershipRole.GATE_STAFF)) throw new ForbiddenException('Gate staff membership required.');
  const now=new Date();
  const gateOpens=new Date(event.startsAt.getTime()-6*60*60*1000);
  if(now<gateOpens||now>event.endsAt) throw new ConflictException('Admission is outside the event check-in window.');
  const updated=await this.prisma.ticket.updateMany({where:{id:ticket.id,status:TicketStatus.ISSUED},data:{status:TicketStatus.USED,checkedInAt:now}});
  if(updated.count!==1) throw new ConflictException('Ticket has already been used or voided.');
  await this.prisma.auditEvent.create({data:{actorUserId:userId,action:'TICKET_CHECKED_IN',entityType:'Ticket',entityId:ticket.id,metadata:{eventId,ticketCode:ticket.ticketCode}}});
  return {checkedIn:true,ticketCode:ticket.ticketCode,eventTitle:event.title,checkedInAt:now};
 }
}