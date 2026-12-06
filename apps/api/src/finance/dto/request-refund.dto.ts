import { IsString, Length } from 'class-validator';
export class RequestRefundDto { @IsString() @Length(10, 2000) reason!: string; }
