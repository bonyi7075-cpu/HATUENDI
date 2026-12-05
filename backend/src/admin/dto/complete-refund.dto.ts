import { IsString, MaxLength, MinLength } from 'class-validator';
export class CompleteRefundDto {
  @IsString()
  @MinLength(4)
  @MaxLength(160)
  providerReference!: string;
}
