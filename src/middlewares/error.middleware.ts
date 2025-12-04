import { Context } from 'elysia';
import { AppError } from '../utils/errors';
import { ResponseHelper } from '../utils/response.helper';
import { validationErrorHandler } from './validation.middleware';

export const errorHandler = (error: unknown, context: Context) => {
  // Handle validation errors first (422)
  const validationResponse = validationErrorHandler(error, context);
  if (validationResponse) {
    return validationResponse;
  }

  // Set default status code
  let statusCode = 500;
  let message = 'Internal server error';
  let details: any = undefined;

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error instanceof Error) {
    if (error.name === 'ValidationError') {
      statusCode = 400;
      message = error.message;
    } else {
      message = error.message;
    }
  }

  // Handle Prisma errors
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const prismaError = error as { code: string };
    if (prismaError.code === 'P2002') {
      statusCode = 409;
      message = 'Resource already exists';
    } else if (prismaError.code === 'P2025') {
      statusCode = 404;
      message = 'Resource not found';
    }
  }

  context.set.status = statusCode;

  return ResponseHelper.error(message, details);
};
