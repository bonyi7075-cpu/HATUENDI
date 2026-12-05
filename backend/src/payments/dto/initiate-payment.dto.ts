import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
export class InitiatePaymentDto {
  @IsIn(['DARAJA', 'FLUTTERWAVE'])
  provider!: 'DARAJA' | 'FLUTTERWAVE';
  @IsOptional()
  @IsString()
  @Matches(/^254[17][0-9]{8}$/)
  phoneNumber?: string;
  @IsOptional()
  @IsString()
  @MaxLength(120)
  customerName?: string;
}
