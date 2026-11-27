import { ApiTags, ApiCookieAuth, ApiBody } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { QuizzesService } from './quizzes.service.js';

@ApiTags('quizzes')
@Controller('courses/:courseId')
export class QuizzesController {
  constructor(private readonly quizzes: QuizzesService) {}

  @ApiCookieAuth('aulunivaSession')
  @Get('quiz-bank')
  @RequirePermission('course:read')
  listBank(@Req() req: AuthorizedRequest, @Param('courseId') courseId: string) {
    return this.quizzes.listBank(req.sessionToken, courseId);
  }

  @ApiBody({
    schema: {
      type: 'object',
      example: {
        kind: 'single_choice',
        prompt: '¿Cuál es el resultado de 2 + 2?',
        pointsUnits: 1000,
        options: [
          { id: 'a', label: '3' },
          { id: 'b', label: '4' },
        ],
        answerKey: { optionIds: ['b'] },
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post('quiz-bank')
  @RequirePermission('course:read')
  createQuestion(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Body() body: unknown,
  ) {
    return this.quizzes.createQuestion(req.sessionToken, courseId, body);
  }

  @ApiCookieAuth('aulunivaSession')
  @Patch('quiz-bank/:questionId')
  @RequirePermission('course:read')
  updateQuestion(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('questionId') questionId: string,
    @Body() body: unknown,
  ) {
    return this.quizzes.updateQuestion(req.sessionToken, courseId, questionId, body);
  }

  @ApiCookieAuth('aulunivaSession')
  @Delete('quiz-bank/:questionId')
  @RequirePermission('course:read')
  deleteQuestion(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('questionId') questionId: string,
  ) {
    return this.quizzes.deleteQuestion(req.sessionToken, courseId, questionId);
  }

  @ApiCookieAuth('aulunivaSession')
  @Get('quizzes')
  @RequirePermission('course:read')
  listQuizzes(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Query('publishedOnly') publishedOnly?: string,
  ) {
    return this.quizzes.listQuizzes(req.sessionToken, courseId, publishedOnly === 'true');
  }

  @ApiCookieAuth('aulunivaSession')
  @Get('quizzes/:quizId')
  @RequirePermission('course:read')
  getQuiz(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
  ) {
    return this.quizzes.getQuiz(req.sessionToken, courseId, quizId);
  }

  @ApiBody({
    schema: {
      type: 'object',
      example: {
        title: 'Cuestionario de prueba',
        instructions: 'Resuelve los ejercicios.',
        unitId: null,
        state: 'draft',
        openAt: null,
        closeAt: null,
        timeZone: null,
        timeLimitMinutes: 20,
        maxAttempts: 2,
        gradingPolicy: 'best',
        shuffleQuestions: false,
        shuffleOptions: false,
        resultsPolicy: 'immediate',
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post('quizzes')
  @RequirePermission('course:read')
  createQuiz(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Body() body: unknown,
  ) {
    return this.quizzes.createQuiz(req.sessionToken, courseId, body);
  }

  @ApiBody({
    schema: {
      type: 'object',
      example: {
        title: 'Cuestionario de prueba',
        instructions: 'Resuelve los ejercicios.',
        unitId: null,
        state: 'published',
        openAt: null,
        closeAt: null,
        timeZone: null,
        timeLimitMinutes: 20,
        maxAttempts: 2,
        gradingPolicy: 'best',
        shuffleQuestions: false,
        shuffleOptions: false,
        resultsPolicy: 'immediate',
      },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Patch('quizzes/:quizId')
  @RequirePermission('course:read')
  updateQuiz(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
    @Body() body: unknown,
  ) {
    return this.quizzes.updateQuiz(req.sessionToken, courseId, quizId, body);
  }

  @ApiBody({
    schema: {
      type: 'object',
      example: { items: [{ questionId: '{{questionId}}', pointsUnits: 1000 }] },
    },
  })
  @ApiCookieAuth('aulunivaSession')
  @Put('quizzes/:quizId/items')
  @RequirePermission('course:read')
  setQuizItems(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
    @Body() body: unknown,
  ) {
    return this.quizzes.setQuizItems(req.sessionToken, courseId, quizId, body);
  }

  @ApiCookieAuth('aulunivaSession')
  @Post('quizzes/:quizId/attempts')
  @RequirePermission('course:read')
  startAttempt(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
  ) {
    return this.quizzes.startOrResumeAttempt(req.sessionToken, courseId, quizId);
  }

  @ApiBody({ schema: { type: 'object', example: { optionId: 'b' } } })
  @ApiCookieAuth('aulunivaSession')
  @Patch('quizzes/:quizId/attempts/:attemptId/answers/:questionId')
  @RequirePermission('course:read')
  saveAnswer(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
    @Param('attemptId') attemptId: string,
    @Param('questionId') questionId: string,
    @Body() body: unknown,
  ) {
    return this.quizzes.saveAnswer(req.sessionToken, courseId, quizId, attemptId, questionId, body);
  }

  @ApiCookieAuth('aulunivaSession')
  @Post('quizzes/:quizId/attempts/:attemptId/submit')
  @RequirePermission('course:read')
  submitAttempt(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
    @Param('attemptId') attemptId: string,
  ) {
    return this.quizzes.submitAttempt(req.sessionToken, courseId, quizId, attemptId);
  }

  @ApiCookieAuth('aulunivaSession')
  @Get('quizzes/:quizId/statistics')
  @RequirePermission('course:read')
  statistics(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
  ) {
    return this.quizzes.statistics(req.sessionToken, courseId, quizId);
  }

  @ApiCookieAuth('aulunivaSession')
  @Get('quizzes/:quizId/essays')
  @RequirePermission('course:read')
  essayQueue(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
  ) {
    return this.quizzes.essayQueue(req.sessionToken, courseId, quizId);
  }

  @ApiBody({
    schema: { type: 'object', example: { awardedUnits: 800, feedback: 'Explicación adecuada.' } },
  })
  @ApiCookieAuth('aulunivaSession')
  @Post('quizzes/:quizId/attempts/:attemptId/essays/:questionId/grade')
  @RequirePermission('course:read')
  gradeEssay(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
    @Param('attemptId') attemptId: string,
    @Param('questionId') questionId: string,
    @Body() body: unknown,
  ) {
    return this.quizzes.gradeEssay(req.sessionToken, courseId, quizId, attemptId, questionId, body);
  }
}
