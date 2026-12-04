/** Erro de negocio com status HTTP. Lancado nos services e tratado no error-handler. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what = 'Registro') => new AppError(404, `${what} não encontrado.`);
export const forbidden = (msg = 'Você não tem permissão para esta ação.') => new AppError(403, msg);
export const badRequest = (msg: string, details?: unknown) => new AppError(400, msg, details);
export const conflict = (msg: string) => new AppError(409, msg);
