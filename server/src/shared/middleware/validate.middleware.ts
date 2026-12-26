import type { NextFunction, Request, Response } from "express";
import type { ZodError, ZodTypeAny } from "zod";
import { ApiResponse } from "../response/apiResponse";

const formatZodErrors = (error: ZodError) => error.issues.map((i) => ({ field: i.path.slice(1).join("."), message: i.message }));

/** Backend Guide §4. */
export const validate =
  (schema: ZodTypeAny) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse({ body: req.body ?? {}, query: req.query ?? {}, params: req.params ?? {} });
    if (!result.success) {
      const errors = formatZodErrors(result.error);
      res.status(422).json(ApiResponse.error(errors.length === 1 ? errors[0].message : "Check the highlighted fields", 422, errors));
      return;
    }
    req.validated = result.data;
    next();
  };
