import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Request } from 'express';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

interface ErrorResponse {
  statusCode: number;
  message: string;
  timestamp: string;
  path: string;
}

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private logger = new Logger('HTTP');

  constructor() {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const startTime = Date.now();
    const request = context.switchToHttp().getRequest<Request>();
    const { method, originalUrl, ip } = request;

    return next.handle().pipe(
      tap(() => {
        // Log des requêtes réussies
        const endTime = Date.now();
        const duration = endTime - startTime;

        this.logger.log(
          `${method} ${originalUrl} - 200 (${duration}ms) - ${ip}`,
        );
      }),
      catchError((error: unknown) => {
        const endTime = Date.now();
        const duration = endTime - startTime;
        const statusCode =
          error instanceof HttpException ? error.getStatus() : 500;

        // Log des erreurs
        this.logger.error(
          `${method} ${originalUrl} -> ${statusCode} (${duration}ms) - ${ip}`,
          error instanceof Error ? error.stack : undefined,
        );

        // Ne pas propager l'erreur si elle est déjà gérée
        if (error instanceof HttpException) {
          return throwError(() => error);
        }

        // Pour les erreurs non gérées, créer une réponse d'erreur standard
        const errorResponse: ErrorResponse = {
          statusCode: 500,
          message: 'Internal Server Error',
          timestamp: new Date().toISOString(),
          path: originalUrl,
        };

        return throwError(() => errorResponse);
      }),
    );
  }
}
