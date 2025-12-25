import { Request, Response, NextFunction,  } from 'express';
import z, {  ZodError, } from 'zod';
import { ValidationError } from '../utils/errors';

type MiddlewareFunction = (
  req: Request,
  res: Response,
  next: NextFunction
) => void;

type ValidateInput = (
  schema: z.ZodObject<{
    body?: z.ZodTypeAny;
    query?: z.ZodTypeAny;
    params?: z.ZodTypeAny;
  }>
) => MiddlewareFunction;

export const validate: ValidateInput =
  (schema): MiddlewareFunction =>
  (req, _res, next) => {
     try {
      schema.safeParse({
        body: req.body,
        query: req.query,
        params: req.params
      });
      next();
    } catch (error) {
     
      if (error instanceof ZodError) {
         console.log('error happens: ', error)
        const formattedErrors = error.issues.map((err) => ({
          path: err.path.join('.'),
          message: err.message,
        }));

        throw new ValidationError('Validation failed', formattedErrors);
      }
    }
  };
