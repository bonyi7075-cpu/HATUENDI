import { IsIn, IsInt, IsString, Length, Max, Min } from 'class-validator';
export class RequestVerificationUploadDto {
  @IsString() @Length(5, 180) fileName!: string;
  @IsIn(['application/pdf', 'image/jpeg', 'image/png']) contentType!: string;
  @IsInt() @Min(1) @Max(10 * 1024 * 1024) sizeBytes!: number;
}
