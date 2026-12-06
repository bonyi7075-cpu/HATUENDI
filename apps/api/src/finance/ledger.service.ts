import { Injectable } from '@nestjs/common';
import { EventCurrency, LedgerAccountType, Prisma } from '@prisma/client';

type SalePosting = {
  orderId: string; reference: string; organisationId: string; currency: EventCurrency;
  grossMinor: number; commissionMinor: number; netMinor: number;
};

@Injectable()
export class LedgerService {
  async postTicketSale(tx: Prisma.TransactionClient, sale: SalePosting) {
    const clearing = await this.account(tx, 'PSP_CLEARING', 'Payment provider clearing', LedgerAccountType.ASSET);
    const payable = await this.account(tx, 'ORGANISER_PAYABLE', 'Organiser payable', LedgerAccountType.LIABILITY);
    const commission = await this.account(tx, 'HATUENDI_COMMISSION', 'HATUENDI commission revenue', LedgerAccountType.REVENUE);
    await tx.journalEntry.create({ data: {
      reference: `LE-SALE-${sale.reference}`, sourceType: 'TICKET_SALE', sourceId: sale.orderId,
      currency: sale.currency, description: `Ticket sale ${sale.reference}`,
      lines: { create: [
        { accountId: clearing.id, organisationId: sale.organisationId, currency: sale.currency, debitMinor: sale.grossMinor, creditMinor: 0 },
        { accountId: payable.id, organisationId: sale.organisationId, currency: sale.currency, debitMinor: 0, creditMinor: sale.netMinor },
        { accountId: commission.id, organisationId: sale.organisationId, currency: sale.currency, debitMinor: 0, creditMinor: sale.commissionMinor },
      ] },
    }});
  }

  async postReversal(tx: Prisma.TransactionClient, sale: SalePosting, sourceType: 'REFUND' | 'PAYMENT_REVERSAL') {
    const clearing = await this.account(tx, 'PSP_CLEARING', 'Payment provider clearing', LedgerAccountType.ASSET);
    const payable = await this.account(tx, 'ORGANISER_PAYABLE', 'Organiser payable', LedgerAccountType.LIABILITY);
    const commission = await this.account(tx, 'HATUENDI_COMMISSION', 'HATUENDI commission revenue', LedgerAccountType.REVENUE);
    await tx.journalEntry.create({ data: {
      reference: `LE-${sourceType}-${sale.reference}`, sourceType, sourceId: sale.orderId,
      currency: sale.currency, description: `Ticket payment reversal ${sale.reference}`,
      lines: { create: [
        { accountId: payable.id, organisationId: sale.organisationId, currency: sale.currency, debitMinor: sale.netMinor, creditMinor: 0 },
        { accountId: commission.id, organisationId: sale.organisationId, currency: sale.currency, debitMinor: sale.commissionMinor, creditMinor: 0 },
        { accountId: clearing.id, organisationId: sale.organisationId, currency: sale.currency, debitMinor: 0, creditMinor: sale.grossMinor },
      ] },
    }});
  }

  async postSettlement(tx: Prisma.TransactionClient, input: { id: string; organisationId: string; currency: EventCurrency; netMinor: number }) {
    const payable = await this.account(tx, 'ORGANISER_PAYABLE', 'Organiser payable', LedgerAccountType.LIABILITY);
    const bank = await this.account(tx, 'BANK_CASH', 'Payout bank account', LedgerAccountType.ASSET);
    await tx.journalEntry.create({ data: {
      reference: `LE-SETTLEMENT-${input.id}`, sourceType: 'SETTLEMENT', sourceId: input.id,
      currency: input.currency, description: `Organiser payout settlement ${input.id}`,
      lines: { create: [
        { accountId: payable.id, organisationId: input.organisationId, currency: input.currency, debitMinor: input.netMinor, creditMinor: 0 },
        { accountId: bank.id, organisationId: input.organisationId, currency: input.currency, debitMinor: 0, creditMinor: input.netMinor },
      ] },
    }});
  }

  private async account(tx: Prisma.TransactionClient, accountCode: string, name: string, type: LedgerAccountType) {
    return tx.ledgerAccount.upsert({
      where: { accountCode },
      create: { accountCode, name, type, isSystem: true },
      update: {},
    });
  }
}
