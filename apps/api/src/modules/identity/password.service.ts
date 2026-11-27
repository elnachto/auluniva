import {
  BadRequestException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { IdentityService } from './identity.service.js';
import { digest, hashPassword, verifyPassword } from './identity.security.js';

const wrongPassword = () =>
  new BadRequestException({
    errorCode: 'CURRENT_PASSWORD_INVALID',
    message: 'La contraseña actual no es correcta.',
  });

@Injectable()
export class PasswordService {
  constructor(
    private readonly database: DatabaseService,
    private readonly identity: IdentityService,
  ) {}

  private async execute<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException({
        errorCode: 'UNCONFIRMED',
        message: 'No se pudo confirmar la operación.',
      });
    }
  }

  change(
    sessionToken: string,
    userId: string,
    input: { currentPassword: string; newPassword: string },
    address: string,
  ) {
    return this.execute(async () => {
      await this.identity.limitPasswordChange(address, userId);
      const account = await this.database.query<{ password_hash: string }>(
        'SELECT password_hash FROM auluniva.users WHERE id=$1',
        [userId],
      );
      const current = account.rows[0]?.password_hash;
      if (!(await verifyPassword(input.currentPassword, current))) throw wrongPassword();
      const next = await hashPassword(input.newPassword);
      const result = await this.database.query<{ changed: boolean }>(
        'SELECT auluniva.change_password($1,$2,$3) AS changed',
        [digest(sessionToken), current, next],
      );
      if (!result.rows[0].changed) throw wrongPassword();
      return { changed: true };
    });
  }

  reset(input: { token: string; password: string }, address: string) {
    return this.execute(async () => {
      await this.identity.limitPasswordReset(address, input.token);
      const hash = await hashPassword(input.password);
      const result = await this.database.query<{ reset: boolean }>(
        'SELECT auluniva.reset_password($1,$2) AS reset',
        [digest(input.token), hash],
      );
      if (!result.rows[0].reset)
        throw new BadRequestException({
          errorCode: 'RESET_UNAVAILABLE',
          message: 'El enlace para restablecer el acceso no está disponible.',
        });
      return { reset: true };
    });
  }
}
