import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { ConfigService } from '@nestjs/config';

interface RequestWithTiming extends Request {
  startTime?: number;
}

@Injectable()
export class LoggingMiddleware implements NestMiddleware {
  private logger = new Logger('HTTP');

  constructor(private configService: ConfigService) {}

  use(req: RequestWithTiming, res: Response, next: NextFunction): void {
    req.startTime = Date.now();
    const { method, originalUrl } = req;

    // Masquer les données sensibles dans l'URL pour les logs
    const sanitizedUrl = this.sanitizeUrl(originalUrl);

    // Log de la requête entrante - format simplifié
    this.logger.log(`${method} ${sanitizedUrl}`);

    // Intercepter la réponse pour logger le résultat
    type SendFunction = (body: unknown) => Response;
    type EndFunction = (
      chunk?: never,
      encoding?: BufferEncoding | (() => void),
      cb?: () => void,
    ) => Response;
    const originalSend: SendFunction = res.send.bind(res) as SendFunction;

    const originalEnd: EndFunction = res.end.bind(res) as EndFunction;

    // Logger les réponses avec res.send

    res.send = (body: unknown): Response => {
      const endTime = Date.now();
      const duration = endTime - (req.startTime || endTime);
      const statusCode = res.statusCode;

      // Log de la réponse sortante - format simplifié avec URL masquée
      this.logger.log(
        `${method} ${sanitizedUrl} -> ${statusCode} (${duration}ms)`,
      );

      return originalSend(body);
    };

    res.end = (
      chunk?: never,
      encoding?: BufferEncoding | (() => void),
      cb?: () => void,
    ): Response => {
      const endTime = Date.now();
      const duration = endTime - (req.startTime || endTime);
      const statusCode = res.statusCode;

      // Log de la réponse sortante - format simplifié avec URL masquée
      this.logger.log(
        `${method} ${sanitizedUrl} -> ${statusCode} (${duration}ms)`,
      );

      // Handle overload where encoding is actually the callback
      let finalCb = cb;
      let finalEncoding = encoding;
      if (typeof encoding === 'function') {
        finalCb = encoding;
        finalEncoding = undefined;
      }

      return originalEnd(chunk, finalEncoding as BufferEncoding, finalCb);
    };

    next();
  }

  private sanitizeUrl(url: string): string {
    // Masquer les emails dans les URLs
    // Pattern: /api/procedures/email@domain.com -> /api/procedures/[EMAIL]
    let sanitized = url.replace(
      /\/api\/procedures\/[^/\s@]+@[^\\/\s@]+\.[^/\s@]+/g,
      '/api/procedures/[EMAIL]',
    );

    // Masquer les IDs dans les URLs
    // Pattern: /api/rendezvous/by-email/abc123 -> /api/rendezvous/by-email/[EMAIL]
    sanitized = sanitized.replace(/\/by-email\/[^/\s]+/g, '/by-email/[EMAIL]');

    // Masquer les IDs UUID ou autres identifiants
    // Pattern: /api/procedures/550e8400-e29b-41d4-a716-446655440000 -> /api/procedures/[ID]
    sanitized = sanitized.replace(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
      '/[ID]',
    );

    // Masquer les IDs numériques dans les paramètres
    // Pattern: /api/rendezvous/12345 -> /api/rendezvous/[ID]
    sanitized = sanitized.replace(/\/\d+(?=\/|$)/g, '/[ID]');

    return sanitized;
  }

  private sanitizeBody(
    body: Record<string, unknown> | null,
  ): Record<string, unknown> | null {
    if (!body) {
      return null;
    }

    // Masquer les données sensibles dans le body
    if (typeof body === 'object') {
      const sanitized: Record<string, unknown> = { ...body };
      const sensitiveFields = [
        'password',
        'token',
        'refresh_token',
        'access_token',
        'email',
        'firstName',
        'lastName',
        'nom',
        'prenom',
        'message',
      ];

      sensitiveFields.forEach((field) => {
        if (sanitized[field]) {
          sanitized[field] = '***MASKED***';
        }
      });

      return sanitized;
    }

    return null;
  }
}
