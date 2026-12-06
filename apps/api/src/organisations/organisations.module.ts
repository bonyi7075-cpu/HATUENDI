import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OrganisationAdminController } from './organisation-admin.controller';
import { OrganisationsController } from './organisations.controller';
import { OrganisationsService } from './organisations.service';
import { PlatformAdminGuard } from './platform-admin.guard';
import { PrivateObjectStorageService } from './private-object-storage.service';
import { VerificationScanController } from './verification-scan.controller';

@Module({
  imports: [AuthModule],
  controllers: [OrganisationsController, OrganisationAdminController, VerificationScanController],
  providers: [OrganisationsService, PlatformAdminGuard, PrivateObjectStorageService],
  exports: [OrganisationsService],
})
export class OrganisationsModule {}