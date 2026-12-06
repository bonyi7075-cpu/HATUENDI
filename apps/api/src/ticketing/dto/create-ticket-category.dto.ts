import { IsDateString, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
export class CreateTicketCategoryDto {
 @IsString() @Length(2,100) name!:string;
 @IsOptional() @IsString() @Length(1,500) description?:string;
 @IsInt() @Min(0) @Max(100000000) priceMinor!:number;
 @IsInt() @Min(1) @Max(1000000) quantity!:number;
 @IsOptional() @IsInt() @Min(1) @Max(20) maxPerOrder?:number;
 @IsOptional() @IsDateString() salesStartAt?:string;
 @IsOptional() @IsDateString() salesEndAt?:string;
}