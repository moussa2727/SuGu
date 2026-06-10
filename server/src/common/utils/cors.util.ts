// common/utils/cors.util.ts
export function parseAllowedOrigins(): string[] {
  const raw = process.env.FRONTEND_URL ?? process.env.CORS_ORIGINS ?? '';
  return raw
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
}

function normalizeOrigin(origin: string): string {
  const url = new URL(origin);
  return `${url.protocol}//${url.host}`;
}

function isLocalhostHostname(hostname: string): boolean {
  return ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
}

export function createCorsOriginValidator() {
  const allowedOrigins = parseAllowedOrigins().map(normalizeOrigin);

  return (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void,
  ) => {
    if (!origin) {
      callback(null, true);
      return;
    }

    let normalizedOrigin: string;
    try {
      normalizedOrigin = normalizeOrigin(origin);
    } catch {
      callback(new Error(`CORS: origin '${origin}' not allowed`));
      return;
    }

    if (allowedOrigins.includes(normalizedOrigin)) {
      callback(null, true);
      return;
    }

    const originHostname = new URL(origin).hostname;
    if (isLocalhostHostname(originHostname)) {
      for (const allowed of allowedOrigins) {
        const allowedUrl = new URL(allowed);
        if (
          isLocalhostHostname(allowedUrl.hostname) &&
          allowedUrl.port === new URL(origin).port
        ) {
          callback(null, true);
          return;
        }
      }
    }

    callback(new Error(`CORS: origin '${origin}' not allowed`));
  };
}

export function getSocketCorsOrigins(): string[] | '*' {
  const allowedOrigins = parseAllowedOrigins();
  return allowedOrigins.length > 0 ? allowedOrigins : '*';
}
