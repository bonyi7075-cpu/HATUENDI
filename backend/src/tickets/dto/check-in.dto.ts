import { IsString, MinLength } from 'class-validator';
export class CheckInDto {
  @IsString()
  @MinLength(20)
  token!: string;
}
