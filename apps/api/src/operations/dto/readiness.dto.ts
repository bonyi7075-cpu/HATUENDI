import { IsBoolean, IsDateString, IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
export class CreateReadinessTaskDto {
  @IsIn(['LICENSING','VENUE','SAFETY','SECURITY','MEDICAL','ARTISTS','PRODUCTION','ACCESSIBILITY','INSURANCE','TICKETING','STAFFING','OTHER']) category!: string;
  @IsString() @Length(3,180) title!: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsBoolean() isRequired?: boolean;
  @IsOptional() @IsDateString() dueAt?: string;
  @IsOptional() @IsString() assignedToUserId?: string;
}
export class UpdateReadinessTaskDto {
  @IsIn(['NOT_STARTED','IN_PROGRESS','BLOCKED','COMPLETE']) status!: string;
}
