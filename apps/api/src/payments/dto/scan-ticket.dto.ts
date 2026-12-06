import { IsString, Length } from 'class-validator';
export class ScanTicketDto {
  @IsString() @Length(20, 300) qrToken!: string;
}
