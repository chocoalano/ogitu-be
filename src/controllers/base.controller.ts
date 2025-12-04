import { Context } from 'elysia';
import { ResponseHelper } from '../utils/response.helper';
import { AppError } from '../utils/errors';

export abstract class BaseController {
  protected handleError(error: unknown) {
    if (error instanceof AppError) {
      return ResponseHelper.error(error.message);
    }

    if (error instanceof Error) {
      return ResponseHelper.error(error.message);
    }

    return ResponseHelper.error('Internal server error');
  }

  protected getUser(context: Context): any {
    return (context as any).user;
  }

  protected getUserId(context: Context): string {
    const user = this.getUser(context);
    return user?.id;
  }

  protected setStatusCode(context: Context, code: number) {
    context.set.status = code;
  }
}

export default BaseController;
