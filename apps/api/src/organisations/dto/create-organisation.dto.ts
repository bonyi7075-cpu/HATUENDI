import { IsOptional, IsString, Length, MaxLength, Matches } from 'class-validator';

export class CreateOrganisationDto {
  @IsString() @Length(2, 200) legalName!: string;
  @IsString() @Length(2, 160) displayName!: string;
  @IsOptional() @IsString() @MaxLength(100) registrationNumber?: string;
  @IsOptional() @IsString() @Matches(/^[A-Z]{2}$/) countryCode?: string;
}