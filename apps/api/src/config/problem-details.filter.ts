import {
  Catch,
  HttpException,
  IntrinsicException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { problemFrom } from './problem-details.js';

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionsHandler');

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<IncomingMessage & { route?: { path?: unknown } }>();
    const response = http.getResponse<ServerResponse>();
    if (!(exception instanceof HttpException) && !(exception instanceof IntrinsicException))
      this.logger.error(exception instanceof Error ? (exception.stack ?? exception) : exception);
    if (response.headersSent) {
      response.end();
      return;
    }
    const route = request.route?.path;
    const matched = typeof route === 'string' && !route.includes('*') ? route : undefined;
    const problem = problemFrom(exception, matched);
    response.statusCode = problem.status;
    response.setHeader('Content-Type', 'application/problem+json; charset=utf-8');
    response.end(JSON.stringify(problem));
  }
}
