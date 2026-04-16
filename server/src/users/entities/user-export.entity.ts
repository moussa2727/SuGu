/**
 * Entité pour l'export des données utilisateur (RGPD)
 */
export class UserDataExportEntity {
  profile!: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    role: string;
    createdAt: Date;
    updatedAt: Date;
  };
  statistics!: {
    loginCount: number;
    lastLogin: Date | null;
    contactCount: number;
  };
  contacts!: {
    id: string;
    message: string;
    adminResponse: string | null;
    createdAt: Date;
  }[];
  sessions!: {
    loginAt: Date;
    logoutAt: Date | null;
    ipAddress: string | null;
    userAgent: string | null;
  }[];
  exportDate!: Date;
  format!: 'json' | 'csv';
}
