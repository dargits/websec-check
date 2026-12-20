import type { Response } from 'express';
import type { ApiErrorBody } from '@websec/shared';

export function sendError(res: Response, status: number, code: string, message: string): void {
  const body: ApiErrorBody = { error: { code, message } };
  res.status(status).json(body);
}
