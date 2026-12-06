import { Body, Controller, Get, Headers, Param, Post, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';
import { IsIn } from 'class-validator';
import { OrganisationsService } from './organisations.service';

class DocumentScanResultDto {
  @IsIn(['CLEAN', 'INFECTED']) status!: 'CLEAN' | 'INFECTED';
}

@Controller('internal/verification-documents')
export class VerificationScanController {
  constructor(private readonly organisations: OrganisationsService, private readonly config: ConfigService) {}

  @Get('pending-scan')
  pendingScans(@Headers('x-hatuendi-scanner-secret') suppliedSecret: string | undefined) {
    this.assertScannerSecret(suppliedSecret);
    return this.organisations.claimPendingDocumentScans();
  }

  @Post(':verificationId/scan-result')
  scanResult(
    @Param('verificationId') verificationId: string,
    @Headers('x-hatuendi-scanner-secret') suppliedSecret: string | undefined,
    @Body() dto: DocumentScanResultDto,
  ) {
    this.assertScannerSecret(suppliedSecret);
    return this.organisations.setDocumentScanResult(verificationId, dto.status);
  }

  private assertScannerSecret(suppliedSecret: string | undefined) {
    const configured = this.config.get<string>('DOCUMENT_SCANNER_WEBHOOK_SECRET');
    if (!configured || configured.length < 32) throw new ServiceUnavailableException('Document scanner callback is not configured.');
    if (!suppliedSecret) throw new UnauthorizedException('Scanner authentication required.');
    const expected = Buffer.from(configured);
    const actual = Buffer.from(suppliedSecret);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      throw new UnauthorizedException('Invalid scanner authentication.');
    }
  }
}
