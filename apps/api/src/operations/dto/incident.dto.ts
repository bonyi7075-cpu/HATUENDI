import { IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
export class CreateIncidentDto {
  @IsString() @Length(2,80) category!: string;
  @IsIn(['LOW','MEDIUM','HIGH','CRITICAL']) severity!: string;
  @IsString() @Length(3,180) summary!: string;
  @IsString() @Length(10,4000) description!: string;
  @IsOptional() @IsString() @MaxLength(180) location?: string;
  @IsOptional() @IsString() assignedToUserId?: string;
}
export class UpdateIncidentDto {
  @IsIn(['OPEN','ACKNOWLEDGED','RESOLVED']) status!: string;
  @IsOptional() @IsString() @MaxLength(4000) actionTaken?: string;
  @IsOptional() @IsString() assignedToUserId?: string;
}
