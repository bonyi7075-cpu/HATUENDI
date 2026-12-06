import { IsInt, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';
export class CreateEventZoneDto {
  @IsString() @Length(2,120) name!: string;
  @IsInt() @Min(1) @Max(100000) capacity!: number;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
}
