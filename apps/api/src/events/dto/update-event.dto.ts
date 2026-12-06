import { IsDateString, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export class UpdateEventDto {
  @IsOptional() @IsString() @Length(3, 200) title?: string;
  @IsOptional() @IsString() @Length(20, 10000) description?: string;
  @IsOptional() @IsDateString() startsAt?: string;
  @IsOptional() @IsDateString() endsAt?: string;
  @IsOptional() @IsString() @Length(3, 80) timezone?: string;
  @IsOptional() @IsInt() @Min(0) @Max(100) ageRestriction?: number;
}
