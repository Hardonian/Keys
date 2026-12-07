import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '../types/errors.js';

export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(
          new ValidationError('Validation failed', {
            errors: error.issues.map((err) => ({
              path: err.path.join('.'),
              message: err.message,
            })),
          })
        );
      } else {
        next(error);
      }
    }
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      // Express 5 exposes query through a getter; retain parsed/coerced values.
      Object.defineProperty(req, 'query', {
        value: schema.parse(req.query), configurable: true, enumerable: true, writable: true,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(
          new ValidationError('Query validation failed', {
            errors: error.issues.map((err) => ({
              path: err.path.join('.'),
              message: err.message,
            })),
          })
        );
      } else {
        next(error);
      }
    }
  };
}

export function validateParams<T extends Request['params']>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      req.params = schema.parse(req.params);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(
          new ValidationError('Parameter validation failed', {
            errors: error.issues.map((err) => ({
              path: err.path.join('.'),
              message: err.message,
            })),
          })
        );
      } else {
        next(error);
      }
    }
  };
}
