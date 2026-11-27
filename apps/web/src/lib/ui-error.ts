import type { MessageKey } from '../i18n/catalog';

export class UiError extends Error {
  constructor(readonly key: MessageKey) {
    super(key);
  }
}
export const errorKey = (cause: unknown): MessageKey =>
  cause instanceof UiError ? cause.key : 'error.operation';
