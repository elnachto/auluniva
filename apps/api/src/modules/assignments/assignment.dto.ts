import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Allow,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

class AssignmentFieldsDto {
  @ApiProperty({ minLength: 2, maxLength: 160 })
  @IsString()
  title!: string;

  @ApiProperty({ maxLength: 8000 })
  @IsString()
  instructions!: string;

  @ApiPropertyOptional({ enum: ['plain', 'html'] })
  @Allow()
  format?: string;

  @ApiProperty({ type: String, nullable: true, example: '2026-12-01' })
  @ValidateIf((_, value) => value !== null)
  @IsString()
  dueDate!: string | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsString()
  unitId?: string | null;

  @ApiPropertyOptional({ type: Boolean })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  acceptingResponses?: boolean;

  @ApiPropertyOptional({
    type: 'object',
    nullable: true,
    properties: {
      timeZone: { type: 'string' },
      dueAt: { type: 'string', format: 'date-time' },
      cutoffAt: { type: 'string', format: 'date-time' },
    },
  })
  @Allow()
  schedule?: object | null;
}

export class CreateAssignmentDto extends AssignmentFieldsDto {
  @ApiProperty({ enum: ['draft', 'published'] })
  @IsIn(['draft', 'published'])
  state!: string;
}

export class UpdateAssignmentDto extends AssignmentFieldsDto {
  @ApiProperty({ enum: ['draft', 'published', 'archived'] })
  @IsIn(['draft', 'published', 'archived'])
  state!: string;

  @ApiProperty({ type: 'integer', minimum: 1 })
  @IsInt()
  @Min(1)
  @Max(2147483646)
  version!: number;
}
