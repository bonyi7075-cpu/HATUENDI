import { IsEmail, IsInt, IsString, Length, Max, Min } from 'class-validator';
export class ReserveTicketsDto {
 @IsString() @Length(2,30) categoryId!:string;
 @IsInt() @Min(1) @Max(20) quantity!:number;
 @IsEmail() buyerEmail!:string;
 @IsString() @Length(7,30) buyerPhone!:string;
 @IsString() @Length(2,200) attendeeName!:string;
}