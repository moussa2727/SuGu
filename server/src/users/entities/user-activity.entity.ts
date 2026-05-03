// ============================================================================
// USER ACTIVITY ENTITY - Activité récente d'un utilisateur
// ============================================================================

export class UserActivityEntity {
  userId!: string;
  lastLogin!: Date | null;
  lastLogout!: Date | null;
  activitySummary!: {
    contactsSent: number;
    logins: number;
    orders: number;
  };
}

export class UserRecentActionEntity {
  id!: string;
  userId!: string;
  actionType!: 'LOGIN' | 'LOGOUT' | 'ORDER' | 'CONTACT' | 'PROFILE_UPDATE';
  description!: string;
  entityId!: string | null;
  entityType!: string | null;
  metadata!: Record<string, unknown> | null;
  ipAddress!: string | null;
  userAgent!: string | null;
  createdAt!: Date;
}
