import { ConflictException, ForbiddenException, Injectable, InternalServerErrorException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { EventCurrency, EventStatus, PaymentStatus, TicketOrderStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PaymentsService {
 constructor(private readonly prisma:PrismaService,private readonly config:ConfigService){}
 async initiate(userId:string,orderReference:string){
  const order=await this.prisma.ticketOrder.findUnique({where:{reference:orderReference},include:{items:{include:{category:{include:{event:{include:{organisation:true}}}}}}}});
  if(!order||order.userId!==userId) throw new NotFoundException('Order not found.');
  if(order.status!==TicketOrderStatus.PENDING_PAYMENT||order.expiresAt<=new Date()) throw new ConflictException('Order is no longer payable.');
  if(order.items.length!==1) throw new ConflictException('This checkout currently supports one ticket category per order.');
  const organisation=order.items[0].category.event.organisation;
  if(order.items[0].category.event.status!==EventStatus.PUBLISHED) throw new ConflictException('Event is not published.');
  if(!organisation.paymentSubaccountId) throw new ConflictException('Organiser payout account is not configured yet.');
  const expectedMajor=order.currency===EventCurrency.KES?order.totalMinor:order.totalMinor/100;
  const existingPayment=await this.prisma.payment.findFirst({where:{orderId:order.id,status:PaymentStatus.INITIATED},orderBy:{createdAt:'desc'}});
  if(existingPayment){
   if(existingPayment.checkoutUrl) return {paymentReference:existingPayment.txRef,checkoutUrl:existingPayment.checkoutUrl,amount:expectedMajor,currency:order.currency,platformCommissionPercent:10,expiresAt:order.expiresAt};
   throw new ConflictException('Payment checkout is already being prepared. Please retry shortly.');
  }
  const secret=this.config.get<string>('FLW_SECRET_KEY');
  const redirect=this.config.get<string>('FLW_REDIRECT_URL');
  if(!secret||!redirect) throw new InternalServerErrorException('Payment provider is not configured.');
  const txRef='HTP'+randomBytes(12).toString('hex').toUpperCase();
  const platformFee=Math.round(order.totalMinor*0.10);
  const payment=await this.prisma.payment.create({data:{orderId:order.id,userId,txRef,amountMinor:order.totalMinor,platformFeeMinor:platformFee,organiserNetMinor:order.totalMinor-platformFee,currency:order.currency}});
  const response=await fetch('https://api.flutterwave.com/v3/payments',{method:'POST',headers:{Authorization:`Bearer ${secret}`,'Content-Type':'application/json'},body:JSON.stringify({
   tx_ref:txRef,amount:expectedMajor,currency:order.currency,redirect_url:redirect,
   customer:{email:order.buyerEmail,phonenumber:order.buyerPhone,name:order.attendeeName},
   payment_options:order.currency===EventCurrency.KES?'card, mpesa':'card',
   session_duration:15,max_retry_attempt:2,
   subaccounts:[{id:organisation.paymentSubaccountId,transaction_charge_type:'percentage',transaction_charge:0.10}],
   customizations:{title:'HATUENDI Tickets',description:`Ticket order ${order.reference}`},
   meta:{order_reference:order.reference},
  })});
  const payload=await response.json() as {status?:string;message?:string;data?:{link?:string}};
  if(!response.ok||payload.status!=='success'||!payload.data?.link){
   await this.prisma.payment.update({where:{id:payment.id},data:{status:PaymentStatus.FAILED,rawProviderStatus:payload.message||'CHECKOUT_INITIATION_FAILED'}});
   throw new InternalServerErrorException('Could not initiate payment. Please retry or contact support.');
  }
  await this.prisma.payment.update({where:{id:payment.id},data:{checkoutUrl:payload.data.link}});
  return {paymentReference:txRef,checkoutUrl:payload.data.link,amount:expectedMajor,currency:order.currency,platformCommissionPercent:10,expiresAt:order.expiresAt};
 }

 async handleWebhook(signature:string|undefined,body:{data?:{id?:number|string;tx_ref?:string;status?:string}}){
  const expected=this.config.get<string>('FLW_WEBHOOK_SECRET_HASH');
  if(!expected||!signature||!this.safeEqual(signature,expected)) throw new UnauthorizedException('Invalid payment webhook signature.');
  const id=body?.data?.id;
  const txRef=body?.data?.tx_ref;
  if(!id||!txRef) return {received:true,ignored:true};
  await this.verifyAndApply(String(id),String(txRef));
  return {received:true};
 }

 async verifyAndApply(providerId:string,txRef:string){
  const secret=this.config.get<string>('FLW_SECRET_KEY');
  if(!secret) throw new InternalServerErrorException('Payment provider is not configured.');
  const payment=await this.prisma.payment.findUnique({where:{txRef},include:{order:{include:{items:{include:{category:true}}}}}});
  if(!payment) throw new NotFoundException('Payment reference not found.');
  if(payment.status===PaymentStatus.SUCCESSFUL||payment.status===PaymentStatus.REFUND_REQUIRED) return {status:payment.status};
  const response=await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(providerId)}/verify`,{headers:{Authorization:`Bearer ${secret}`}});
  if(!response.ok) throw new InternalServerErrorException('Payment verification service unavailable.');
  const result=await response.json() as {data?:{id?:number;tx_ref?:string;status?:string;currency?:string;amount?:number}};
  const tx=result.data;
  const expectedAmount=payment.currency===EventCurrency.KES?payment.amountMinor:payment.amountMinor/100;
  if(!tx||String(tx.tx_ref)!==payment.txRef||tx.currency!==payment.currency||Number(tx.amount)!==expectedAmount||tx.status!=='successful'){
   await this.prisma.payment.update({where:{id:payment.id},data:{status:PaymentStatus.FAILED,providerTransactionId:String(providerId),rawProviderStatus:tx?.status||'VERIFICATION_MISMATCH'}});
   return {status:PaymentStatus.FAILED};
  }
  const paidBeforeExpiry=payment.order.status===TicketOrderStatus.PENDING_PAYMENT&&payment.order.expiresAt>new Date();
  return this.prisma.$transaction(async db=>{
   const claimed=await db.payment.updateMany({where:{id:payment.id,status:PaymentStatus.INITIATED},data:{status:paidBeforeExpiry?PaymentStatus.SUCCESSFUL:PaymentStatus.REFUND_REQUIRED,providerTransactionId:String(providerId),verifiedAt:new Date(),rawProviderStatus:tx.status}});
   if(claimed.count!==1){
    const current=await db.payment.findUnique({where:{id:payment.id},select:{status:true}});
    return {status:current?.status||PaymentStatus.FAILED};
   }
   let finalStatus:PaymentStatus=paidBeforeExpiry?PaymentStatus.SUCCESSFUL:PaymentStatus.REFUND_REQUIRED;
   if(paidBeforeExpiry){
    const orderUpdate=await db.ticketOrder.updateMany({where:{id:payment.orderId,status:TicketOrderStatus.PENDING_PAYMENT,expiresAt:{gt:new Date()}},data:{status:TicketOrderStatus.PAID,paidAt:new Date()}});
    if(orderUpdate.count!==1){
     finalStatus=PaymentStatus.REFUND_REQUIRED;
     await db.payment.update({where:{id:payment.id},data:{status:finalStatus}});
    }
   }
   const entries=finalStatus===PaymentStatus.SUCCESSFUL
    ? [{account:'PSP_CLEARING' as const,side:'DEBIT' as const,amountMinor:payment.amountMinor},{account:'ORGANISER_PAYABLE' as const,side:'CREDIT' as const,amountMinor:payment.organiserNetMinor},{account:'PLATFORM_COMMISSION_REVENUE' as const,side:'CREDIT' as const,amountMinor:payment.platformFeeMinor}]
    : [{account:'PSP_CLEARING' as const,side:'DEBIT' as const,amountMinor:payment.amountMinor},{account:'CUSTOMER_REFUND_PAYABLE' as const,side:'CREDIT' as const,amountMinor:payment.amountMinor}];
   await db.ledgerTransaction.create({data:{reference:`PAYMENT:${payment.txRef}`,paymentId:payment.id,orderId:payment.orderId,currency:payment.currency,amountMinor:payment.amountMinor,description:finalStatus===PaymentStatus.SUCCESSFUL?'Ticket sale and platform commission':'Captured payment awaiting customer refund',entries:{create:entries.map(entry=>({...entry,currency:payment.currency}))}}});
   if(finalStatus===PaymentStatus.SUCCESSFUL){
    for(const item of payment.order.items){
     for(let i=0;i<item.quantity;i++){
      const code=randomBytes(20).toString('hex').toUpperCase();
      await db.ticket.create({data:{orderId:payment.orderId,categoryId:item.categoryId,ticketCode:code,qrTokenHash:createHash('sha256').update(code).digest('hex'),attendeeName:payment.order.attendeeName}});
     }
    }
    await db.auditEvent.create({data:{actorUserId:payment.userId,action:'TICKET_ORDER_PAID',entityType:'TicketOrder',entityId:payment.orderId,metadata:{txRef:payment.txRef,providerTransactionId:String(providerId),platformFeeMinor:payment.platformFeeMinor,organiserNetMinor:payment.organiserNetMinor}}});
   } else {
    await db.auditEvent.create({data:{actorUserId:null,action:'PAYMENT_REQUIRES_REFUND',entityType:'Payment',entityId:payment.id,metadata:{txRef:payment.txRef,orderId:payment.orderId}}});
   }
   return {status:finalStatus};
  });
 }

 private safeEqual(a:string,b:string){
  const x=Buffer.from(a),y=Buffer.from(b);
  return x.length===y.length&&timingSafeEqual(x,y);
 }
}
