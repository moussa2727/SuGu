/**
 * Entité pour l'activité récente d'un utilisateur
 */
export class UserActivityEntity {
  userId!: string;
  lastLogin!: Date | null;
  lastLogout!: Date | null;
  lastContact!: {
    id: string;
    date: Date;
    subject: string;
  } | null;
  activitySummary!: {
    contactsSent: number;
    logins: number;
  };
}

/**
 * Entité pour les actions récentes
 */
export class UserRecentActionEntity {
  id!: string;
  userId!: string;
  actionType!: 'LOGIN' | 'LOGOUT' | 'SEND_CONTACT';
  description!: string;
  entityId!: string | null;
  entityType!: string | null;
  metadata!: Record<string, any> | null;
  ipAddress!: string | null;
  userAgent!: string | null;
  createdAt!: Date;
}
