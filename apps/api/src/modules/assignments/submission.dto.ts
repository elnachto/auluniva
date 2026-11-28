import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Max, MaxLength, Min } from 'class-validator';

export class SendSubmissionDto {
  @ApiProperty({ type: 'integer', minimum: 0, description: 'Versión del borrador.' })
  @IsInt()
  @Min(0)
  @Max(2147483646)
  version!: number;

  @ApiProperty({ type: 'integer', minimum: 1, description: 'Versión de la tarea leída.' })
  @IsInt()
  @Min(1)
  @Max(2147483646)
  assignmentVersion!: number;
}

export class SaveDraftDto extends SendSubmissionDto {
  @ApiProperty({ maxLength: 8000 })
  @IsString()
  @MaxLength(8000)
  body!: string;
}
