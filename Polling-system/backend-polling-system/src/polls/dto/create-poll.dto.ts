import { IsString, IsBoolean, IsOptional, IsNumber, IsArray, ArrayMinSize, Max, Min, ValidateNested, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';

export class PollOptionDto {
  @IsString()
  text: string;
}

export class CreatePollDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsBoolean()
  isPublic: boolean;

  @IsNumber()
  @Min(30, { message: 'Poll duration must be at least 30 minutes' })
  @Max(120, { message: 'Poll duration cannot exceed 2 hours (120 minutes)' })
  expiresInMinutes: number;

  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => PollOptionDto)
  options: PollOptionDto[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  invitedUserIds?: string[];
}
