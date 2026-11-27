import { ApiTags, ApiCookieAuth, ApiBody } from '@nestjs/swagger';
import { BadRequestException, Body, Controller, HttpCode, Post, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { requireEmptyCourseQuery } from '../courses/course.input.js';
import { normalEmail, parseRoster, validName } from '../students/roster.js';
import { fields } from './teaching.input.js';
import { TeachingDirectoryService } from './teaching-directory.service.js';

export function directInvite(value: unknown) {
  const v = fields(value, ['name', 'email', 'category']);
  const category = v.category ?? '';
  if (
    typeof v.name !== 'string' ||
    typeof v.email !== 'string' ||
    typeof category !== 'string' ||
    !validName(v.name) ||
    !normalEmail(v.email) ||
    category.trim().length > 100 ||
    /[\p{Cc}\p{Cf}]/u.test(category)
  )
    throw new BadRequestException();
  return { name: v.name.trim(), email: normalEmail(v.email)!, category: category.trim() };
}
@ApiTags('teaching')
@Controller('teaching/directory')
export class TeachingDirectoryController {
  constructor(private readonly service: TeachingDirectoryService) {}
  @ApiBody({
    schema: {
      type: 'object',
      example: {
        name: 'Docente de Prueba',
        email: 'nuevo.docente@example.test',
        category: 'Auxiliar',
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post()
  @RequirePermission('teaching:manage')
  invite(@Req() r: AuthorizedRequest, @Body() b: unknown, @Query() q: Record<string, unknown>) {
    requireEmptyCourseQuery(q);
    return this.service.invite(r.sessionToken, directInvite(b));
  }
  @ApiBody({
    schema: {
      type: 'object',
      example: {
        rows: [{ name: 'Docente de Prueba', email: 'nuevo.docente@example.test' }],
        dryRun: true,
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post('batch')
  @HttpCode(200)
  @RequirePermission('teaching:manage')
  batch(@Req() r: AuthorizedRequest, @Body() b: unknown, @Query() q: Record<string, unknown>) {
    requireEmptyCourseQuery(q);
    return this.service.batch(r.sessionToken, parseRoster(b));
  }
}
