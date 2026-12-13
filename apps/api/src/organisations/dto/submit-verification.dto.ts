import { ArrayMaxSize, ArrayUnique, IsArray, IsOptional, IsString, MaxLength } from 'class-validator';

export class SubmitVerificationDto {
  // Private object-storage keys only; never public URLs or client filesystem paths.
  @IsString() @MaxLength(500) registrationDocumentKey!: string;
  @IsOptional() @IsArray() @ArrayMaxSize(10) @ArrayUnique()
  @IsString({ each: true }) @MaxLength(500, { each: true })
  supportingDocumentKeys?: string[];
}