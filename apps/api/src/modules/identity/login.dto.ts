import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class LoginDto {
  static readonly invalidMessage = 'Introduce correo y contraseña.';
  static readonly unknownFieldMessage = 'La solicitud contiene campos no admitidos.';
  static readonly shapeMessage = 'Revisa los datos de tu cuenta.';

  @ApiProperty({ format: 'email', maxLength: 254, example: 'persona@institucion.example' })
  @IsString()
  email!: string;

  @ApiProperty({
    format: 'password',
    minLength: 1,
    maxLength: 128,
    example: 'escribe-aqui-tu-clave',
  })
  @IsString()
  password!: string;
}
