import { IsDateString, IsIn, IsOptional, IsString, Length, MaxLength, Matches } from 'class-validator';

export class CreateEventDto {
  @IsString() @Length(3, 200) title!: string;
  @IsString() @Length(20, 10000) description!: string;
  @IsString() @Length(2, 80) category!: string;
  @IsString() @Length(2, 200) venueName!: string;
  @IsString() @Length(5, 500) venueAddress!: string;
  @IsString() @Length(2, 120) city!: string;
  @IsOptional() @IsString() @Matches(/^[A-Z]{2}$/) countryCode?: string;
  @IsDateString() startsAt!: string;
  @IsDateString() endsAt!: string;
  @IsOptional() @IsString() @MaxLength(80) timezone?: string;
  @IsIn(['KES', 'USD']) currency!: 'KES' | 'USD';
  @IsOptional() @IsString() @MaxLength(500) coverImageKey?: string;
}