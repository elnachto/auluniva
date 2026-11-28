import { BadRequestException, ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

export interface DtoMessages {
  invalidMessage?: string;
  unknownFieldMessage?: string;
  shapeMessage?: string;
}

export interface FieldFailure {
  field: string;
  rules: string[];
}

function failures(errors: ValidationError[], parent = ''): FieldFailure[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : String(error.property);
    const own = error.constraints ? [{ field, rules: Object.keys(error.constraints) }] : [];
    return [...own, ...failures(error.children ?? [], field)];
  });
}

export function validationFailure(errors: ValidationError[]): BadRequestException {
  const target = errors[0]?.target;
  const dto = target?.constructor as DtoMessages | undefined;
  const fields = failures(errors);
  const unknownField = fields.some((failure) => failure.rules.includes('whitelistValidation'));
  const message = Array.isArray(target)
    ? dto?.shapeMessage
    : unknownField
      ? dto?.unknownFieldMessage
      : dto?.invalidMessage;
  return new BadRequestException({
    statusCode: 400,
    error: 'Bad Request',
    message: message ?? 'Bad Request',
    errors: fields.slice(0, 20),
  });
}

export const createValidationPipe = () =>
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: validationFailure,
  });

export function plain(dto: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(dto).filter(([, value]) => value !== undefined));
}
