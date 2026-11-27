import { ApiTags, ApiCookieAuth, ApiBody, ApiConsumes, ApiHeader } from '@nestjs/swagger';
import type { ServerResponse } from 'node:http';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  PayloadTooLargeException,
  Post,
  Put,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { FilesService, type FilePurpose } from './files.service.js';
import { MAX_FILE_BYTES } from './magic-bytes.js';

function readRawBuffer(req: AuthorizedRequest, limit: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > limit) {
        req.pause();
        reject(
          new PayloadTooLargeException({
            errorCode: 'FILE_TOO_LARGE',
            message: 'El archivo supera el límite máximo de 25 MB.',
          }),
        );
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

@ApiTags('files')
@Controller('courses/:courseId')
export class FilesController {
  constructor(private readonly files: FilesService) {}

  @ApiCookieAuth('aulunivaSession')
  @ApiConsumes('application/octet-stream')
  @ApiBody({ schema: { type: 'string', format: 'binary' } })
  @ApiHeader({
    name: 'x-file-name',
    required: false,
    description: 'Nombre del archivo codificado con encodeURIComponent; por defecto archivo.',
  })
  @ApiHeader({
    name: 'x-file-purpose',
    required: false,
    schema: { type: 'string', enum: ['material', 'submission', 'general'] },
  })
  @Post('files')
  @RequirePermission('course:read')
  async upload(@Req() req: AuthorizedRequest, @Param('courseId') courseId: string) {
    const rawHeaderName = String(req.headers['x-file-name'] ?? 'archivo');
    let decodedName = rawHeaderName;
    try {
      decodedName = decodeURIComponent(rawHeaderName);
    } catch {}
    const purposeHeader = String(req.headers['x-file-purpose'] ?? 'material');
    const purpose: FilePurpose =
      purposeHeader === 'submission' || purposeHeader === 'general' ? purposeHeader : 'material';
    const buffer = await readRawBuffer(req, MAX_FILE_BYTES);
    if (buffer.length === 0) {
      throw new BadRequestException({ errorCode: 'EMPTY_FILE', message: 'El archivo está vacío.' });
    }
    return this.files.uploadFile(req.sessionToken, courseId, decodedName, purpose, buffer);
  }

  @ApiCookieAuth('aulunivaSession')
  @Get('files/:fileId/download')
  @RequirePermission('course:read')
  async download(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('fileId') fileId: string,
    @Res() res: ServerResponse,
  ) {
    const data = await this.files.downloadFile(req.sessionToken, courseId, fileId);
    res.setHeader('Content-Type', data.mimeType);
    res.setHeader('Content-Length', String(data.byteSize));
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(data.fileName)}`,
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    data.stream.pipe(res);
  }

  @ApiCookieAuth('aulunivaSession')
  @Get('materials')
  @RequirePermission('course:read')
  listMaterials(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Query('publishedOnly') publishedOnly?: string,
  ) {
    return this.files.listMaterials(req.sessionToken, courseId, publishedOnly === 'true');
  }

  @ApiBody({
    schema: {
      type: 'object',
      example: {
        title: 'Material de prueba',
        description: 'PDF de apoyo',
        kind: 'file',
        fileId: '{{fileId}}',
        unitId: '{{unitId}}',
        state: 'draft',
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post('materials')
  @RequirePermission('course:read')
  createMaterial(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Body() body: unknown,
  ) {
    return this.files.createMaterial(req.sessionToken, courseId, body);
  }

  @ApiBody({ schema: { type: 'object', example: { state: 'published' } } })
  @ApiCookieAuth('aulunivaSession')
  @Patch('materials/:materialId')
  @RequirePermission('course:read')
  updateMaterialState(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('materialId') materialId: string,
    @Body() body: { state?: string },
  ) {
    const state = body?.state === 'published' ? 'published' : 'draft';
    return this.files.updateMaterialState(req.sessionToken, courseId, materialId, state);
  }

  @ApiCookieAuth('aulunivaSession')
  @Delete('materials/:materialId')
  @RequirePermission('course:read')
  deleteMaterial(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('materialId') materialId: string,
  ) {
    return this.files.deleteMaterial(req.sessionToken, courseId, materialId);
  }

  @ApiCookieAuth('aulunivaSession')
  @Get('assignments/:assignmentId/submissions/:submissionId/attachments')
  @RequirePermission('course:read')
  listSubmissionAttachments(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('assignmentId') assignmentId: string,
    @Param('submissionId') submissionId: string,
  ) {
    return this.files.listSubmissionAttachments(
      req.sessionToken,
      courseId,
      assignmentId,
      submissionId,
    );
  }

  @ApiBody({ schema: { type: 'object', example: { fileIds: ['{{fileId}}'] } } })
  @ApiCookieAuth('aulunivaSession')
  @Put('assignments/:assignmentId/submissions/:submissionId/attachments')
  @RequirePermission('course:read')
  setSubmissionAttachments(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('assignmentId') assignmentId: string,
    @Param('submissionId') submissionId: string,
    @Body() body: { fileIds?: unknown },
  ) {
    return this.files.setSubmissionAttachments(
      req.sessionToken,
      courseId,
      assignmentId,
      submissionId,
      body?.fileIds,
    );
  }
}
