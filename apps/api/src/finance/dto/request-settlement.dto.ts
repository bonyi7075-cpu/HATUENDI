import { IsDateString, IsIn } from 'class-validator';
export class RequestSettlementDto {
  @IsIn(['KES', 'USD']) currency!: 'KES' | 'USD';
  @IsDateString() periodStart!: string;
  @IsDateString() periodEnd!: string;
}
