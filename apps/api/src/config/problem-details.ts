import { HttpException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { STATUS_CODES } from 'node:http';

export class ProblemDetails {
  @ApiProperty({ example: 'about:blank' })
  type!: string;

  @ApiProperty({ example: 'Bad Request' })
  title!: string;

  @ApiProperty({ example: 400 })
  status!: number;

  @ApiProperty({ example: 'Introduce correo y contraseña.' })
  detail!: string;

  @ApiPropertyOptional({
    example: '/api/v1/courses/:courseId',
    description: 'Plantilla de la ruta, nunca el identificador pedido. Falta si no hubo ruta.',
  })
  instance?: string;

  @ApiPropertyOptional({ description: 'Extensión: mismo texto que ya usaba la web.' })
  message?: string;

  @ApiPropertyOptional({ description: 'Extensión: código estable del error.' })
  errorCode?: string;

  @ApiPropertyOptional({ description: 'Extensión: nombre del estado HTTP.' })
  error?: string;

  @ApiPropertyOptional({ description: 'Extensión: estado HTTP.' })
  statusCode?: number;

  @ApiPropertyOptional({
    type: 'array',
    items: { type: 'object' },
    description: 'Extensión: campos rechazados por la validación.',
  })
  errors?: { field: string; rules: string[] }[];
}

type Members = Record<string, unknown>;

const isRecord = (value: unknown): value is Members =>
  !!value && typeof value === 'object' && !Array.isArray(value);

function members(exception: unknown): { status: number; body: Members } {
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const response = exception.getResponse();
    return {
      status,
      body: isRecord(response) ? response : { statusCode: status, message: response },
    };
  }
  const failure = isRecord(exception) ? exception : {};
  const status = failure.statusCode;
  if (
    typeof status === 'number' &&
    status >= 400 &&
    status < 500 &&
    typeof failure.message === 'string'
  )
    return { status, body: { statusCode: status, message: failure.message } };
  return { status: 500, body: { statusCode: 500, message: 'Internal server error' } };
}

export function problemFrom(exception: unknown, route?: string): ProblemDetails & Members {
  const { status, body } = members(exception);
  const title = STATUS_CODES[status] ?? 'Error';
  const { message } = body;
  return {
    ...body,
    type: 'about:blank',
    title,
    status,
    detail:
      typeof message === 'string' && message
        ? message
        : Array.isArray(message)
          ? message.join(' ')
          : title,
    ...(route ? { instance: route } : {}),
  };
}
