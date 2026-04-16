import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';

export interface ErrorResponse {
  statusCode: number;
  message: string;
  error: string;
  timestamp: string;
  path: string;
  method: string;
  requestId?: string;
  details?: unknown;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);
  private readonly isProduction = process.env.NODE_ENV === 'production';

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = this.getRequestId(request);

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Erreur interne du serveur';
    let error = 'Internal Server Error';
    let details: unknown;

    // Gestion des exceptions HTTP
    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        error = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null
      ) {
        const resp = exceptionResponse as Record<string, unknown>;
        message = (resp.message as string) || message;
        error = (resp.error as string) || error;
        details = resp.details || resp.errors;
      }
    }
    // Gestion des erreurs Prisma
    else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      statusCode = this.getPrismaStatusCode(exception.code);
      message = this.getPrismaMessage(exception.code, exception.meta);
      error = 'Database Error';
      details = this.isProduction
        ? undefined
        : { code: exception.code, meta: exception.meta };
    } else if (exception instanceof Prisma.PrismaClientValidationError) {
      statusCode = HttpStatus.BAD_REQUEST;
      message = 'Erreur de validation des données';
      error = 'Validation Error';
      details = this.isProduction ? undefined : exception.message;
    } else if (exception instanceof Prisma.PrismaClientInitializationError) {
      statusCode = HttpStatus.SERVICE_UNAVAILABLE;
      message = 'Erreur de connexion à la base de données';
      error = 'Database Connection Error';
      details = this.isProduction ? undefined : exception.message;
    }
    // Gestion des erreurs génériques
    else if (exception instanceof Error) {
      message = exception.message;
      error = exception.name;
      details = this.isProduction ? undefined : exception.stack;
    }

    // Journalisation de l'erreur
    this.logError(exception, request, statusCode, message, requestId);

    const errorResponse: ErrorResponse = {
      statusCode,
      message,
      error,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      requestId,
      details: this.isProduction ? undefined : details,
    };

    response.status(statusCode).json(errorResponse);
  }

  private getRequestId(request: Request): string | undefined {
    return (
      (request.headers['x-request-id'] as string) ||
      (request.headers['x-correlation-id'] as string) ||
      undefined
    );
  }

  private getPrismaStatusCode(code: string): number {
    const statusMap: Record<string, number> = {
      P2000: HttpStatus.BAD_REQUEST,
      P2001: HttpStatus.NOT_FOUND,
      P2002: HttpStatus.CONFLICT,
      P2003: HttpStatus.BAD_REQUEST,
      P2004: HttpStatus.BAD_REQUEST,
      P2005: HttpStatus.BAD_REQUEST,
      P2006: HttpStatus.BAD_REQUEST,
      P2007: HttpStatus.BAD_REQUEST,
      P2008: HttpStatus.BAD_REQUEST,
      P2009: HttpStatus.BAD_REQUEST,
      P2010: HttpStatus.BAD_REQUEST,
      P2011: HttpStatus.BAD_REQUEST,
      P2012: HttpStatus.BAD_REQUEST,
      P2013: HttpStatus.BAD_REQUEST,
      P2014: HttpStatus.BAD_REQUEST,
      P2015: HttpStatus.NOT_FOUND,
      P2016: HttpStatus.BAD_REQUEST,
      P2017: HttpStatus.BAD_REQUEST,
      P2018: HttpStatus.NOT_FOUND,
      P2019: HttpStatus.BAD_REQUEST,
      P2020: HttpStatus.BAD_REQUEST,
      P2021: HttpStatus.SERVICE_UNAVAILABLE,
      P2022: HttpStatus.BAD_REQUEST,
      P2023: HttpStatus.BAD_REQUEST,
      P2024: HttpStatus.REQUEST_TIMEOUT,
      P2025: HttpStatus.NOT_FOUND,
      P2026: HttpStatus.BAD_REQUEST,
      P2027: HttpStatus.BAD_REQUEST,
      P2028: HttpStatus.INTERNAL_SERVER_ERROR,
      P2030: HttpStatus.BAD_REQUEST,
      P2031: HttpStatus.BAD_REQUEST,
      P2033: HttpStatus.BAD_REQUEST,
      P2034: HttpStatus.BAD_REQUEST,
    };
    return statusMap[code] || HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private getPrismaMessage(code: string, meta?: unknown): string {
    const messages: Record<string, string> = {
      P2000: 'La valeur fournie est trop longue pour le champ',
      P2001: 'Enregistrement non trouvé',
      P2002: `Un enregistrement avec cette valeur existe déjà`,
      P2003: 'Contrainte de clé étrangère échouée',
      P2004: 'Contrainte de base de données échouée',
      P2005: 'Valeur invalide pour le champ',
      P2006: 'La valeur fournie ne correspond pas au type attendu',
      P2007: 'Erreur de validation des données',
      P2008: 'Erreur de parsing de la requête',
      P2009: 'Erreur de validation de la requête',
      P2010: "Erreur d'exécution de la requête brute",
      P2011: 'Contrainte NOT NULL échouée',
      P2012: 'Valeur manquante pour un champ requis',
      P2013: 'Le champ requis est manquant',
      P2014: 'La relation requise est manquante',
      P2015: 'Enregistrement associé non trouvé',
      P2016: 'Erreur de requête sur les données JSON',
      P2017: 'Relation non connectée',
      P2018: 'Enregistrement connecté non trouvé',
      P2019: "Erreur d'entrée",
      P2020: 'Valeur hors limites',
      P2021: "La table demandée n'existe pas",
      P2022: "La colonne demandée n'existe pas",
      P2023: 'Type de données incohérent',
      P2024: 'Timeout de connexion à la base de données',
      P2025: "L'enregistrement demandé n'existe pas",
      P2026:
        'Le fournisseur de base de données ne supporte pas cette fonctionnalité',
      P2027: 'Erreur multiple de base de données',
      P2028: 'Erreur de transaction',
      P2030: 'Impossible de trouver un adaptateur de base de données',
      P2031: 'Le fournisseur Prisma ne supporte pas cette opération',
      P2033: 'Le nombre de variables dans la requête dépasse la limite',
      P2034: "Transaction échouée en raison d'un conflit d'écriture",
    };

    let message = messages[code] || 'Erreur de base de données';

    // Ajouter des détails spécifiques si disponibles
    if (meta) {
      if ((meta as Record<string, unknown>).target) {
        message = `${message} (${String((meta as Record<string, unknown>).target)})`;
      }
      if ((meta as Record<string, unknown>).field_name) {
        message = `${message} - Champ: ${String((meta as Record<string, unknown>).field_name)}`;
      }
    }

    return message;
  }

  private logError(
    exception: unknown,
    request: Request,
    statusCode: number,
    message: string,
    requestId?: string,
  ) {
    const logData = {
      statusCode,
      message,
      path: request.url,
      method: request.method,
      ip: request.ip,
      userAgent: request.headers['user-agent'],
      requestId,
    };

    if (statusCode >= 500) {
      this.logger.error(
        `${request.method} ${request.url} ${statusCode} - ${message}`,
        exception instanceof Error ? exception.stack : undefined,
        logData,
      );
    } else if (statusCode >= 400) {
      this.logger.warn(
        `${request.method} ${request.url} ${statusCode} - ${message}`,
        logData,
      );
    } else {
      this.logger.log(
        `${request.method} ${request.url} ${statusCode}`,
        logData,
      );
    }
  }
}
