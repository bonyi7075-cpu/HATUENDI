import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsString, Length, Max, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class OrderItemInput {
  @IsString() @Length(10, 40) ticketTypeId!: string;
  @IsInt() @Min(1) @Max(20) quantity!: number;
}
export class CreateOrderDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10)
  @ValidateNested({ each: true }) @Type(() => OrderItemInput)
  items!: OrderItemInput[];
}
