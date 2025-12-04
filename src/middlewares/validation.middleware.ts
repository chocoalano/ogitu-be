import { Context } from 'elysia';
import { logger } from '@/utils/logger';

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

export class ValidationErrorResponse {
  message: string;
  errors: Record<string, string[]>;

  constructor(message: string = 'The given data was invalid.') {
    this.message = message;
    this.errors = {};
  }

  addError(field: string, message: string) {
    if (!this.errors[field]) {
      this.errors[field] = [];
    }
    this.errors[field].push(message);
  }

  toJSON() {
    return {
      message: this.message,
      errors: this.errors,
    };
  }
}

export const formatValidationError = (error: any): ValidationErrorResponse => {
  const response = new ValidationErrorResponse('The given data was invalid.');
  
  // Handle Elysia validation error wrapped in Error object
  if (error.type === 'body' || error.code === 'VALIDATION') {
    // Try to parse the actual validation error from message
    let validationError = error;
    
    // If error message is a JSON string, parse it
    if (typeof error.message === 'string' && error.message.includes('"type": "validation"')) {
      try {
        validationError = JSON.parse(error.message);
        logger.debug('Parsed validation error from message string');
      } catch (e) {
        logger.warn('Failed to parse error.message as JSON', { error: error.message });
      }
    }
    
    // Now check if we have the actual validation error
    if (validationError.type === 'validation') {
      // Handle root level validation (missing body or wrong type)
      if (validationError.on === 'body' && validationError.property === 'root') {
        // Check nested errors array first
        if (validationError.errors && Array.isArray(validationError.errors) && validationError.errors.length > 0) {
          const firstError = validationError.errors[0];
          
          if (firstError.schema && firstError.schema.required) {
            firstError.schema.required.forEach((field: string) => {
              response.addError(field, `The ${field} field is required.`);
            });
            logger.debug('Added errors from firstError.schema.required', { fields: firstError.schema.required });
            return response;
          }
        }
        
        // Fallback: check direct schema
        if (validationError.schema && validationError.schema.required) {
          validationError.schema.required.forEach((field: string) => {
            response.addError(field, `The ${field} field is required.`);
          });
          logger.debug('Added errors from validationError.schema.required', { fields: validationError.schema.required });
          return response;
        }
      }
      
      // Handle field-level validation errors
      if (validationError.errors && Array.isArray(validationError.errors)) {
        validationError.errors.forEach((err: any) => {
          // Get field name from path
          const field = err.path?.split('/').filter(Boolean).join('.') || err.property || 'unknown';
          
          // Determine appropriate message based on error type
          let message = err.message || err.summary || 'Invalid value';
          
          if (err.schema) {
            const schema = err.schema;
            
            // Required field
            if (err.type === 45 || message.includes('required')) {
              message = `The ${field} field is required.`;
            }
            // Min length
            else if (schema.minLength) {
              message = `The ${field} must be at least ${schema.minLength} characters.`;
            }
            // Max length
            else if (schema.maxLength) {
              message = `The ${field} must not exceed ${schema.maxLength} characters.`;
            }
          }
          
          response.addError(field, message);
        });
      }
    }
  }

  // Original validation error handling
  if (error.type === 'validation') {
    // Handle root level validation (missing body or wrong type)
    if (error.on === 'body' && error.property === 'root') {
      // Check nested errors array first
      if (error.errors && Array.isArray(error.errors) && error.errors.length > 0) {
        const firstError = error.errors[0];
        
        if (firstError.schema && firstError.schema.required) {
          firstError.schema.required.forEach((field: string) => {
            response.addError(field, `The ${field} field is required.`);
          });
          logger.debug('Added errors from firstError.schema.required', { fields: firstError.schema.required });
          return response;
        }
      }
      
      // Fallback: check direct schema
      if (error.schema && error.schema.required) {
        error.schema.required.forEach((field: string) => {
          response.addError(field, `The ${field} field is required.`);
        });
        logger.debug('Added errors from error.schema.required', { fields: error.schema.required });
        return response;
      }
      
      // If no required fields found, return generic body error
      logger.debug('No required fields found, adding generic body error');
      response.addError('body', 'Request body must be a valid JSON object.');
      return response;
    }
    
    // Handle field-level validation errors
    if (error.errors && Array.isArray(error.errors)) {
      error.errors.forEach((err: any) => {
        // Get field name from path
        const field = err.path?.split('/').filter(Boolean).join('.') || err.property || 'unknown';
        
        // Determine appropriate message based on error type
        let message = err.message || err.summary || 'Invalid value';
        
        if (err.schema) {
          const schema = err.schema;
          
          // Required field
          if (err.type === 45 || message.includes('required')) {
            message = `The ${field} field is required.`;
          }
          // Email format
          else if (schema.format === 'email') {
            message = `The ${field} must be a valid email address.`;
          }
          // Min length
          else if (schema.minLength) {
            message = `The ${field} must be at least ${schema.minLength} characters.`;
          }
          // Max length
          else if (schema.maxLength) {
            message = `The ${field} must not exceed ${schema.maxLength} characters.`;
          }
          // Date format
          else if (schema.format === 'date') {
            message = `The ${field} must be a valid date (YYYY-MM-DD).`;
          }
        }
        
        response.addError(field, message);
      });
    }

    // If still no errors added, parse from schema
    if (Object.keys(response.errors).length === 0 && error.schema) {
      const schema = error.schema;
      if (schema.required && Array.isArray(schema.required)) {
        schema.required.forEach((field: string) => {
          response.addError(field, `The ${field} field is required.`);
        });
      }
    }
  }

  // If no specific errors were added, add a general error
  if (Object.keys(response.errors).length === 0) {
    response.addError('body', error.message || 'Invalid request body');
  }

  return response;
};

export const validationErrorHandler = (error: any, context: Context) => {
  if (error.type === 'validation' || error.code === 'VALIDATION_ERROR') {
    const formattedError = formatValidationError(error);
    context.set.status = 422;
    return formattedError.toJSON();
  }
  return null;
};
