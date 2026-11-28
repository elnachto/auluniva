import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CreateCourseDto {
  @ApiProperty({ minLength: 2, maxLength: 160 })
  @IsString()
  name!: string;

  @ApiProperty({ pattern: '^[a-z0-9][a-z0-9_-]{1,39}$' })
  @IsString()
  code!: string;

  @ApiProperty({ maxLength: 4000 })
  @IsString()
  description!: string;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsString()
  subjectId?: string | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsString()
  periodId?: string | null;
}
