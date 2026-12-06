import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsInt, IsOptional, IsString, Length, Max, Min, ValidateNested, IsIn } from 'class-validator';

class VenueInput {
  @IsString() @Length(2, 180) name!: string;
  @IsString() @Length(5, 300) address!: string;
  @IsString() @Length(2, 100) city!: string;
  @IsOptional() @IsString() @Length(2, 2) countryCode?: string;
  @IsOptional() @IsInt() @Min(1) capacity?: number;
}
class ArtistInput {
  @IsString() @Length(2, 180) name!: string;
}
class TicketTypeInput {
  @IsString() @Length(2, 100) name!: string;
  @IsOptional() @IsString() @Length(0, 500) description?: string;
  @IsInt() @Min(0) @Max(100000000) priceMinor!: number;
  @IsInt() @Min(1) @Max(1000000) quantity!: number;
  @IsOptional() @IsInt() @Min(1) @Max(20) maxPerOrder?: number;
  @IsOptional() @IsDateString() salesStartAt?: string;
  @IsOptional() @IsDateString() salesEndAt?: string;
}
export class CreateEventDto {
  @IsString() @Length(3, 200) title!: string;
  @IsString() @Length(20, 10000) description!: string;
  @IsDateString() startsAt!: string;
  @IsDateString() endsAt!: string;
  @IsOptional() @IsString() @Length(3, 80) timezone?: string;
  @IsOptional() @IsInt() @Min(0) @Max(100) ageRestriction?: number;
  @IsIn(['KES', 'USD']) currency!: 'KES' | 'USD';
  @ValidateNested() @Type(() => VenueInput) venue!: VenueInput;
  @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => ArtistInput)
  artists!: ArtistInput[];
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => TicketTypeInput)
  ticketTypes!: TicketTypeInput[];
}
