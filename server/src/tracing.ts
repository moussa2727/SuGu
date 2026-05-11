// tracing.ts - Version sans Resource
// ============================================================================
// OPEN TELEMETRY TRACING - VERSION SANS RESOURCE
// ============================================================================

import { NodeSDK } from '@opentelemetry/sdk-node';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { NestInstrumentation } from '@opentelemetry/instrumentation-nestjs-core';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-grpc';

// ============================================================================
// CONFIGURATION
// ============================================================================

const OTEL_CONFIG = {
  collectorUrl: process.env.OTEL_COLLECTOR_URL,
  serviceName: process.env.OTEL_SERVICE_NAME || 'nestjs-api',
  environment: process.env.NODE_ENV || 'development',
  disabled: process.env.OTEL_DISABLED === 'true',
};

// ============================================================================
// DÉMARRAGE CONDITIONNEL
// ============================================================================

let sdk: NodeSDK | null = null;

if (!OTEL_CONFIG.disabled && OTEL_CONFIG.collectorUrl) {
  try {
    // Pas de Resource, laisser le SDK utiliser les valeurs par défaut
    const traceExporter = new OTLPTraceExporter({
      url: OTEL_CONFIG.collectorUrl,
      timeoutMillis: 5000,
    });

    sdk = new NodeSDK({
      traceExporter,
      instrumentations: [
        new HttpInstrumentation(),
        new ExpressInstrumentation(),
        new NestInstrumentation(),
      ],
    });

    sdk.start();
    console.log(`[OTEL] Tracing activé -> ${OTEL_CONFIG.collectorUrl}`);

    const shutdown = (): void => {
      if (sdk) {
        sdk.shutdown().catch((err: Error) => {
          console.error("[OTEL] Erreur à l'arrêt:", err.message);
        });
      }
    };

    process.once('SIGTERM', shutdown);
    process.once('SIGINT', shutdown);
  } catch (err: unknown) {
    const error = err as Error;
    console.error('[OTEL] Erreur de démarrage:', error.message);
  }
} else {
  console.log('[OTEL] Tracing désactivé');
}

export { sdk };
