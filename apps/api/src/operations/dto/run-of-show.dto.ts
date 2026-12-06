import { IsDateString, IsInt, IsIn, IsOptional, IsString, Length, Max, Min, MaxLength } from 'class-validator';
export class CreateRunOfShowItemDto {
  @IsInt() @Min(1) @Max(1000) sequence!: number;
  @IsString() @Length(2,180) title!: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsDateString() startsAt!: string;
  @IsDateString() endsAt!: string;
  @IsOptional() @IsString() assignedToUserId?: string;
}
export class UpdateRunOfShowItemDto {
  @IsOptional() @IsIn(['PLANNED','IN_PROGRESS','COMPLETED','SKIPPED']) status?: string;
}
