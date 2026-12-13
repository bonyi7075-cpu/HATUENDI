import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes, createHash } from 'node:crypto';
import { EventStatus, MembershipRole, TicketOrderStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTicketCategoryDto } from './dto/create-ticket-category.dto';
import { ReserveTicketsDto } from './dto/reserve-tickets.dto';

@Injectable()
export class TicketingService {
 constructor(private readonly prisma:PrismaService){}
 async createCategory(userId:string,eventId:string,dto:CreateTicketCategoryDto){
  const event=await this.prisma.event.findUnique({where:{id:eventId}});
  if(!event) throw new NotFoundException('Event not found.');
  if(event.status!==EventStatus.DRAFT&&event.status!==EventStatus.APPROVED) throw new ConflictException('Ticket categories can only be configured before publication.');
  await this.requireManager(userId,event.organisationId);
  if(dto.salesStartAt&&dto.salesEndAt&&new Date(dto.salesEndAt)<=new Date(dto.salesStartAt)) throw new ConflictException('Ticket sales end must be after sales start.');
  return this.prisma.ticketCategory.create({data:{eventId,name:dto.name.trim(),description:dto.description?.trim(),priceMinor:dto.priceMinor,currency:event.currency,totalQuantity:dto.quantity,availableQuantity:dto.quantity,maxPerOrder:dto.maxPerOrder||10,salesStartAt:dto.salesStartAt?new Date(dto.salesStartAt):null,salesEndAt:dto.salesEndAt?new Date(dto.salesEndAt):null}});
 }
 async listPublic(eventId:string){
  const event=await this.prisma.event.findFirst({where:{id:eventId,status:EventStatus.PUBLISHED}});
  if(!event) throw new NotFoundException('Published event not found.');
  return this.prisma.ticketCategory.findMany({where:{eventId,isActive:true},select:{id:true,name:true,description:true,priceMinor:true,currency:true,availableQuantity:true,maxPerOrder:true,salesStartAt:true,salesEndAt:true},orderBy:{priceMinor:'asc'}});
 }
 async reserve(userId:string,dto:ReserveTicketsDto){
  const category=await this.prisma.ticketCategory.findUnique({where:{id:dto.categoryId},include:{event:true}});
  if(!category||!category.isActive||category.event.status!==EventStatus.PUBLISHED) throw new NotFoundException('Ticket category is not available.');
  const now=new Date();
  if(category.salesStartAt&&category.salesStartAt>now) throw new ConflictException('Ticket sales have not opened.');
  if(category.salesEndAt&&category.salesEndAt<=now) throw new ConflictException('Ticket sales have closed.');
  if(dto.quantity>category.maxPerOrder) throw new ConflictException('Requested quantity exceeds the per-order limit.');
  await this.releaseExpired(category.id);
  const reference='HT'+randomBytes(8).toString('hex').toUpperCase();
  const expiresAt=new Date(Date.now()+15*60*1000);
  return this.prisma.$transaction(async tx=>{
   const stock=await tx.ticketCategory.updateMany({where:{id:category.id,isActive:true,availableQuantity:{gte:dto.quantity}},data:{availableQuantity:{decrement:dto.quantity}}});
   if(stock.count!==1) throw new ConflictException('Insufficient ticket inventory.');
   const total=category.priceMinor*dto.quantity;
   const order=await tx.ticketOrder.create({data:{reference,userId,buyerEmail:dto.buyerEmail.toLowerCase(),attendeeName:dto.attendeeName,buyerPhone:dto.buyerPhone,currency:category.currency,totalMinor:total,expiresAt,items:{create:{categoryId:category.id,quantity:dto.quantity,unitPriceMinor:category.priceMinor,lineTotalMinor:total}}}});
   return {orderReference:order.reference,status:order.status,totalMinor:order.totalMinor,currency:order.currency,expiresAt:order.expiresAt,paymentRequired:true};
  });
 }
 async listOrders(userId:string){
  const pending=await this.prisma.ticketOrder.findMany({
   where:{userId,status:TicketOrderStatus.PENDING_PAYMENT,expiresAt:{lte:new Date()}},
   select:{id:true},
   take:100,
  });
  for(const order of pending) await this.releaseExpiredByOrder(order.id);
  return this.prisma.ticketOrder.findMany({
   where:{userId},
   select:{
    reference:true,status:true,totalMinor:true,currency:true,expiresAt:true,createdAt:true,
    items:{select:{quantity:true,category:{select:{name:true,event:{select:{title:true,startsAt:true,venueName:true,city:true}}}}}},
    tickets:{select:{ticketCode:true,status:true,checkedInAt:true}},
   },
   orderBy:{createdAt:'desc'},
   take:50,
  });
 }
 async getOrder(userId:string,reference:string){
  const order=await this.prisma.ticketOrder.findUnique({where:{reference},include:{items:{include:{category:{select:{name:true,event:{select:{title:true,startsAt:true,venueName:true,city:true}}}}}}}});
  if(!order||order.userId!==userId) throw new NotFoundException('Order not found.');
  if(order.status===TicketOrderStatus.PENDING_PAYMENT&&order.expiresAt<=new Date()) await this.releaseExpiredByOrder(order.id);
  return this.prisma.ticketOrder.findUnique({where:{reference},include:{items:{include:{category:{select:{name:true}}}},tickets:{select:{ticketCode:true,status:true,checkedInAt:true}}}});
 }
 private async releaseExpired(categoryId:string){
  const orders=await this.prisma.ticketOrder.findMany({where:{status:TicketOrderStatus.PENDING_PAYMENT,expiresAt:{lte:new Date()},items:{some:{categoryId}}},include:{items:true}});
  for(const order of orders) await this.releaseExpiredByOrder(order.id);
 }
 private async releaseExpiredByOrder(orderId:string){
  await this.prisma.$transaction(async tx=>{
   const changed=await tx.ticketOrder.updateMany({where:{id:orderId,status:TicketOrderStatus.PENDING_PAYMENT,expiresAt:{lte:new Date()}},data:{status:TicketOrderStatus.EXPIRED}});
   if(changed.count!==1)return;
   const items=await tx.ticketOrderItem.findMany({where:{orderId}});
   for(const item of items) await tx.ticketCategory.update({where:{id:item.categoryId},data:{availableQuantity:{increment:item.quantity}}});
  });
 }
 private async requireManager(userId:string,organisationId:string){
  const m=await this.prisma.membership.findFirst({where:{userId,organisationId,isActive:true}});
  if(!m||(m.role!==MembershipRole.OWNER&&m.role!==MembershipRole.ADMIN&&m.role!==MembershipRole.EVENT_MANAGER)) throw new ForbiddenException('Event-manager membership required.');
 }
}