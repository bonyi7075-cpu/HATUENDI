import { IsString, Length } from 'class-validator';
export class SetPaymentSubaccountDto {
 @IsString() @Length(5,100) subaccountId!:string;
}