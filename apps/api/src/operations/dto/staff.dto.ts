import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
export class AssignEventStaffDto {
  @IsString() userId!: string;
  @IsIn(['GATE_STAFF','EVENT_OPERATIONS','SAFETY_LEAD','MEDICAL_LEAD','SECURITY_LEAD','RUNNER','FINANCE']) role!: string;
  @IsOptional() @IsString() @MaxLength(120) zoneName?: string;
}
