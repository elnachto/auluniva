import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsObject,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ROSTER_LIMIT } from './roster.js';

export class RosterRowDto {
  @ApiProperty({ maxLength: 400 })
  @IsString()
  @MaxLength(400)
  name!: string;

  @ApiProperty({ maxLength: 400 })
  @IsString()
  @MaxLength(400)
  email!: string;
}

export class ImportStudentsDto {
  @ApiProperty({ type: () => [RosterRowDto], minItems: 1, maxItems: ROSTER_LIMIT })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(ROSTER_LIMIT)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => RosterRowDto)
  rows!: RosterRowDto[];

  @ApiProperty({ type: Boolean, description: 'true solo revisa las filas sin crear cuentas.' })
  @IsBoolean()
  dryRun!: boolean;
}
