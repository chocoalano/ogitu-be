import { Elysia } from 'elysia';
import { formatValidationError } from '@/middlewares/validation.middleware';

export const validationPlugin = new Elysia()
  .onError(({ error, set }) => {
    if ((error as any).type === 'validation') {
      set.status = 422;
      return formatValidationError(error).toJSON();
    }
  })
  .mapResponse(({ response, set }) => {
    // Intercept validation error responses before they're sent
    if (response && typeof response === 'object' && (response as any).type === 'validation') {
      set.status = 422;
      return new Response(
        JSON.stringify(formatValidationError(response).toJSON()),
        {
          status: 422,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );
    }
  });
