import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { DocumentScanStatus, MembershipRole, OrganisationStatus, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrganisationDto } from './dto/create-organisation.dto';
import { SubmitVerificationDto } from './dto/submit-verification.dto';
import { ReviewVerificationDto } from './dto/review-verification.dto';
import { RequestVerificationUploadDto } from './dto/request-verification-upload.dto';
import { PrivateObjectStorageService } from './private-object-storage.service';

@Injectable()
export class OrganisationsService {
  constructor(private readonly prisma: PrismaService, private readonly storage: PrivateObjectStorageService) {}

  async create(userId: string, dto: CreateOrganisationDto) {
    const slugBase = this.slugify(dto.displayName);
    const slug = `${slugBase}-${randomBytes(3).toString('hex')}`;
    return this.prisma.$transaction(async (tx) => {
      const organisation = await tx.organisation.create({
        data: {
          legalName: dto.legalName.trim(),
          displayName: dto.displayName.trim(),
          slug,
          registrationNumber: dto.registrationNumber?.trim() || null,
          countryCode: (dto.countryCode || 'KE').toUpperCase(),
          status: OrganisationStatus.PENDING_VERIFICATION,
        },
      });
      await tx.membership.create({
        data: { userId, organisationId: organisation.id, role: MembershipRole.OWNER },
      });
      await tx.auditEvent.create({
        data: { actorUserId: userId, action: 'ORGANISATION_CREATED', entityType: 'Organisation', entityId: organisation.id },
      });
      return organisation;
    });
  }

  async listMine(userId: string) {
    return this.prisma.organisation.findMany({
      where: { memberships: { some: { userId, isActive: true } } },
      include: { memberships: { where: { userId, isActive: true }, select: { role: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listMembers(userId: string, organisationId: string) {
    await this.requireMembership(userId, organisationId);
    return this.prisma.membership.findMany({
      where: { organisationId, isActive: true },
      include: { user: { select: { id: true, email: true, firstName: true, lastName: true, status: true } } },
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async getMine(userId: string, organisationId: string) {
    await this.requireMembership(userId, organisationId);
    return this.prisma.organisation.findUnique({
      where: { id: organisationId },
      include: { verificationCases: { orderBy: { submittedAt: 'desc' }, take: 5, select: {
        id: true, status: true, documentScanStatus: true, submittedAt: true, reviewedAt: true, reviewNotes: true,
      } } },
    });
  }

  async createVerificationUploadUrl(userId: string, organisationId: string, dto: RequestVerificationUploadDto) {
    const membership = await this.requireMembership(userId, organisationId);
    if (membership.role !== MembershipRole.OWNER && membership.role !== MembershipRole.ADMIN) {
      throw new ForbiddenException('Only organisation owners and administrators can upload verification documents.');
    }
    const organisation = await this.prisma.organisation.findUnique({ where: { id: organisationId } });
    if (!organisation) throw new NotFoundException('Organisation not found.');
    if (organisation.status === OrganisationStatus.VERIFIED || organisation.status === OrganisationStatus.SUSPENDED) {
      throw new ForbiddenException('This organisation cannot submit verification documents.');
    }
    const extension = dto.fileName.toLowerCase().split('.').pop() || '';
    const allowed: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
    if (allowed[extension] !== dto.contentType) throw new ConflictException('File extension and content type must match an allowed PDF/JPEG/PNG format.');
    const key = `verification/${organisationId}/${userId}/${randomBytes(18).toString('hex')}.${extension}`;
    return { storageKey: key, ...this.storage.createUploadUrl(key, dto.contentType) };
  }

  async submitVerification(userId: string, organisationId: string, dto: SubmitVerificationDto) {
    const membership = await this.requireMembership(userId, organisationId);
    if (membership.role !== MembershipRole.OWNER && membership.role !== MembershipRole.ADMIN) {
      throw new ForbiddenException('Only organisation owners and administrators can submit verification.');
    }
    const organisation = await this.prisma.organisation.findUnique({ where: { id: organisationId } });
    if (!organisation) throw new NotFoundException('Organisation not found.');
    if (organisation.status === OrganisationStatus.VERIFIED) throw new ConflictException('Organisation is already verified.');
    if (organisation.status === OrganisationStatus.SUSPENDED) throw new ForbiddenException('This organisation is suspended.');
    const documentKeys = [dto.registrationDocumentKey, ...(dto.supportingDocumentKeys || [])];
    if (new Set(documentKeys).size !== documentKeys.length) throw new ConflictException('Each verification document must be uploaded only once.');
    for (const key of documentKeys) {
      if (!key.startsWith(`verification/${organisationId}/`)) throw new ForbiddenException('Verification document key does not belong to this organisation.');
      const object = await this.storage.headObject(key);
      if (object.sizeBytes < 1 || object.sizeBytes > 10 * 1024 * 1024) throw new ConflictException('Verification document must be between 1 byte and 10 MB.');
      if (!['application/pdf', 'image/jpeg', 'image/png'].includes(object.contentType)) throw new ConflictException('Uploaded document type is not allowed.');
    }
    const pending = await this.prisma.organisationVerification.findFirst({
      where: { organisationId, status: VerificationStatus.PENDING },
      orderBy: { submittedAt: 'desc' },
    });
    if (pending && pending.documentScanStatus !== DocumentScanStatus.INFECTED) {
      throw new ConflictException('A verification submission is already awaiting malware scan or administrator review.');
    }

    return this.prisma.$transaction(async (tx) => {
      const data = {
        submittedByUserId: userId,
        registrationDocument: dto.registrationDocumentKey,
        supportingDocuments: dto.supportingDocumentKeys || [],
        documentScanStatus: DocumentScanStatus.PENDING_SCAN,
        submittedAt: new Date(),
        reviewNotes: null,
      };
      const submission = pending
        ? await tx.organisationVerification.update({ where: { id: pending.id }, data })
        : await tx.organisationVerification.create({ data: { ...data, organisationId } });
      await tx.organisation.update({
        where: { id: organisationId },
        data: { status: OrganisationStatus.PENDING_VERIFICATION },
      });
      await tx.auditEvent.create({
        data: { actorUserId: userId, action: 'ORGANISATION_VERIFICATION_SUBMITTED', entityType: 'OrganisationVerification', entityId: submission.id },
      });
      return { id: submission.id, status: submission.status, documentScanStatus: submission.documentScanStatus, submittedAt: submission.submittedAt };
    });
  }

  async listPending() {
    return this.prisma.organisationVerification.findMany({
      where: { status: VerificationStatus.PENDING },
      include: { organisation: { select: { id: true, legalName: true, displayName: true, countryCode: true, registrationNumber: true } },
        submittedBy: { select: { id: true, email: true, firstName: true, lastName: true } } },
      orderBy: { submittedAt: 'asc' },
    });
  }

  async getVerificationDocuments(verificationId: string) {
    const submission = await this.prisma.organisationVerification.findUnique({ where: { id: verificationId } });
    if (!submission) throw new NotFoundException('Verification submission not found.');
    if (submission.documentScanStatus !== DocumentScanStatus.CLEAN) throw new ForbiddenException('Documents are not available until malware scanning is complete.');
    const supporting = Array.isArray(submission.supportingDocuments) ? submission.supportingDocuments.filter((value): value is string => typeof value === 'string') : [];
    return {
      registrationDocument: submission.registrationDocument ? this.storage.createReadUrl(submission.registrationDocument) : null,
      supportingDocuments: supporting.map(key => this.storage.createReadUrl(key)),
    };
  }

  async claimPendingDocumentScans(batchSize = 10) {
    const staleBefore = new Date(Date.now() - 30 * 60 * 1000);
    const candidates = await this.prisma.organisationVerification.findMany({
      where: {
        status: VerificationStatus.PENDING,
        documentScanStatus: DocumentScanStatus.PENDING_SCAN,
        OR: [{ scanClaimedAt: null }, { scanClaimedAt: { lte: staleBefore } }],
      },
      orderBy: { submittedAt: 'asc' }, take: Math.min(Math.max(batchSize, 1), 25),
    });
    const claimed = [];
    for (const submission of candidates) {
      const lease = await this.prisma.organisationVerification.updateMany({
        where: {
          id: submission.id, status: VerificationStatus.PENDING,
          documentScanStatus: DocumentScanStatus.PENDING_SCAN,
          OR: [{ scanClaimedAt: null }, { scanClaimedAt: { lte: staleBefore } }],
        },
        data: { scanClaimedAt: new Date(), scanAttemptCount: { increment: 1 } },
      });
      if (lease.count !== 1) continue;
      const supporting = Array.isArray(submission.supportingDocuments)
        ? submission.supportingDocuments.filter((value): value is string => typeof value === 'string') : [];
      const keys = [submission.registrationDocument, ...supporting].filter((key): key is string => !!key);
      claimed.push({ verificationId: submission.id, documents: keys.map(key => ({ key, downloadUrl: this.storage.createScannerReadUrl(key).downloadUrl })) });
    }
    return claimed;
  }

  async setDocumentScanResult(verificationId: string, result: 'CLEAN' | 'INFECTED') {
    const submission = await this.prisma.organisationVerification.findUnique({ where: { id: verificationId } });
    if (!submission) throw new NotFoundException('Verification submission not found.');
    const status = result === 'CLEAN' ? DocumentScanStatus.CLEAN : DocumentScanStatus.INFECTED;
    if (submission.documentScanStatus === status) return { id: verificationId, documentScanStatus: status };
    if (submission.status !== VerificationStatus.PENDING || submission.documentScanStatus !== DocumentScanStatus.PENDING_SCAN) {
      throw new ConflictException('Only pending, unscanned verification submissions can receive a scan result.');
    }
    await this.prisma.organisationVerification.update({ where: { id: verificationId }, data: { documentScanStatus: status, scanClaimedAt: null } });
    await this.prisma.auditEvent.create({ data: {
      action: result === 'CLEAN' ? 'VERIFICATION_DOCUMENTS_SCANNED_CLEAN' : 'VERIFICATION_DOCUMENTS_QUARANTINED',
      entityType: 'OrganisationVerification', entityId: verificationId,
    }});
    return { id: verificationId, documentScanStatus: status };
  }

  async review(reviewerId: string, verificationId: string, dto: ReviewVerificationDto) {
    const submission = await this.prisma.organisationVerification.findUnique({ where: { id: verificationId } });
    if (!submission) throw new NotFoundException('Verification submission not found.');
    if (submission.status !== VerificationStatus.PENDING) throw new ConflictException('This submission has already been reviewed.');
    if (submission.documentScanStatus !== DocumentScanStatus.CLEAN) throw new ConflictException('Documents must pass malware scanning before an administrator can review this submission.');
    const nextStatus = dto.decision === 'APPROVED' ? VerificationStatus.APPROVED : VerificationStatus.REJECTED;
    const nextOrganisationStatus = dto.decision === 'APPROVED' ? OrganisationStatus.VERIFIED : OrganisationStatus.REJECTED;

    return this.prisma.$transaction(async (tx) => {
      const claimed = await tx.organisationVerification.updateMany({
        where: { id: verificationId, status: VerificationStatus.PENDING },
        data: { status: nextStatus, reviewedByUserId: reviewerId, reviewedAt: new Date(), reviewNotes: dto.notes || null },
      });
      if (claimed.count !== 1) throw new ConflictException('This submission has already been reviewed.');
      await tx.organisation.update({
        where: { id: submission.organisationId },
        data: { status: nextOrganisationStatus },
      });
      await tx.auditEvent.create({
        data: { actorUserId: reviewerId, action: `ORGANISATION_VERIFICATION_${dto.decision}`, entityType: 'OrganisationVerification', entityId: verificationId,
          metadata: { organisationId: submission.organisationId, notes: dto.notes || null } },
      });
      return { id: verificationId, status: nextStatus, organisationStatus: nextOrganisationStatus };
    });
  }

  private async requireMembership(userId: string, organisationId: string) {
    const membership = await this.prisma.membership.findFirst({
      where: { userId, organisationId, isActive: true },
    });
    if (!membership) throw new ForbiddenException('You do not have access to this organisation.');
    return membership;
  }

  private slugify(value: string): string {
    return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 160) || 'organisation';
  }
}