import { IsString, Length } from 'class-validator';
export class CheckInDto {
 @IsString() @Length(20,100) ticketCode!:string;
}