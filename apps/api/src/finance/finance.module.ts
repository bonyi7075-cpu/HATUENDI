import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PlatformAdminGuard } from '../organisations/platform-admin.guard';
import { LedgerService } from './ledger.service';
import { FinanceService } from './finance.service';
import { PesapalClient } from '../payments/pesapal.client';
import { RefundsController } from './refunds.controller';
import { AdminRefundsController } from './admin-refunds.controller';
import { OrganisationFinanceController } from './organisation-finance.controller';
import { AdminSettlementsController } from './admin-settlements.controller';

@Module({
  imports: [AuthModule],
  controllers: [RefundsController, AdminRefundsController, OrganisationFinanceController, AdminSettlementsController],
  providers: [FinanceService, LedgerService, PesapalClient, PlatformAdminGuard],
})
export class FinanceModule {}
