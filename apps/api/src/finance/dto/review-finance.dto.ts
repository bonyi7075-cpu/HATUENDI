import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
export class ReviewFinanceDto {
  @IsIn(['APPROVE', 'REJECT']) decision!: 'APPROVE' | 'REJECT';
  @IsOptional() @IsString() @MaxLength(2000) notes?: string;
}
export class MarkSettlementPaidDto {
  @IsString() @MaxLength(120) payoutReference!: string;
}
