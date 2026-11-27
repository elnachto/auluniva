import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req } from '@nestjs/common';
import { RequirePermission, type AuthorizedRequest } from '../identity/access.policy.js';
import { QuizzesService } from './quizzes.service.js';

@Controller('v1/courses/:courseId')
export class QuizzesController {
  constructor(private readonly quizzes: QuizzesService) {}

  @Get('quiz-bank')
  @RequirePermission('course:read')
  listBank(@Req() req: AuthorizedRequest, @Param('courseId') courseId: string) {
    return this.quizzes.listBank(req.sessionToken, courseId);
  }

  @Post('quiz-bank')
  @RequirePermission('course:read')
  createQuestion(@Req() req: AuthorizedRequest, @Param('courseId') courseId: string, @Body() body: unknown) {
    return this.quizzes.createQuestion(req.sessionToken, courseId, body);
  }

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

  @Delete('quiz-bank/:questionId')
  @RequirePermission('course:read')
  deleteQuestion(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('questionId') questionId: string,
  ) {
    return this.quizzes.deleteQuestion(req.sessionToken, courseId, questionId);
  }

  @Get('quizzes')
  @RequirePermission('course:read')
  listQuizzes(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Query('publishedOnly') publishedOnly?: string,
  ) {
    return this.quizzes.listQuizzes(req.sessionToken, courseId, publishedOnly === 'true');
  }

  @Get('quizzes/:quizId')
  @RequirePermission('course:read')
  getQuiz(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
  ) {
    return this.quizzes.getQuiz(req.sessionToken, courseId, quizId);
  }

  @Post('quizzes')
  @RequirePermission('course:read')
  createQuiz(@Req() req: AuthorizedRequest, @Param('courseId') courseId: string, @Body() body: unknown) {
    return this.quizzes.createQuiz(req.sessionToken, courseId, body);
  }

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

  @Post('quizzes/:quizId/attempts')
  @RequirePermission('course:read')
  startAttempt(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
  ) {
    return this.quizzes.startOrResumeAttempt(req.sessionToken, courseId, quizId);
  }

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

  @Get('quizzes/:quizId/statistics')
  @RequirePermission('course:read')
  statistics(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
  ) {
    return this.quizzes.statistics(req.sessionToken, courseId, quizId);
  }

  @Get('quizzes/:quizId/essays')
  @RequirePermission('course:read')
  essayQueue(
    @Req() req: AuthorizedRequest,
    @Param('courseId') courseId: string,
    @Param('quizId') quizId: string,
  ) {
    return this.quizzes.essayQueue(req.sessionToken, courseId, quizId);
  }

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
