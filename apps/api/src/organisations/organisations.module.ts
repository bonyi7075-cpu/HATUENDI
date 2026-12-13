import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OrganisationAdminController } from './organisation-admin.controller';
import { OrganisationsController } from './organisations.controller';
import { OrganisationsService } from './organisations.service';
import { PlatformAdminGuard } from './platform-admin.guard';

@Module({
  imports: [AuthModule],
  controllers: [OrganisationsController, OrganisationAdminController],
  providers: [OrganisationsService, PlatformAdminGuard],
  exports: [OrganisationsService],
})
export class OrganisationsModule {}