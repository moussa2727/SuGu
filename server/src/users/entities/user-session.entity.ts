// ============================================================================
// USER SESSION ENTITY - Session utilisateur
// ============================================================================

export class UserSessionEntity {
  id!: string;
  userId!: string;
  sessionId!: string;
  socketId!: string | null;
  expiresAt!: Date;
  lastActivity!: Date;
  isActive!: boolean;
  ipAddress!: string | null;
  userAgent!: string | null;
  deviceInfo!: Record<string, unknown> | null;
  createdAt!: Date;
}

export class UserActiveSessionsEntity {
  userId!: string;
  total!: number;
  sessions!: UserSessionEntity[];
}
