// idempotency.decorator.ts
import {
  createParamDecorator,
  ExecutionContext,
  BadRequestException,
} from '@nestjs/common';
import { Request } from 'express';

export const IdempotencyKey = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const key = request.headers['idempotency-key'] as string;

    if (!key) {
      throw new BadRequestException('Idempotency-Key header requis');
    }

    // Format: UUID v4 ou UUID v7
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(key)) {
      throw new BadRequestException('Idempotency-Key doit être un UUID valide');
    }

    return key;
  },
);
