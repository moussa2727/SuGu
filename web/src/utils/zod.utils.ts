// src/utils/zod.utils.ts
import { ZodError, ZodIssue } from 'zod';

export function formatZodErrors(
  error: ZodError
): Array<{ path: string; message: string }> {
  return error.issues.map((issue: ZodIssue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}
