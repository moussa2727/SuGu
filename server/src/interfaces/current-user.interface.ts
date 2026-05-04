import { UserRole } from '@prisma/client';

export interface CurrentUser {
  id: string;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone: string;
  isActive: boolean;
  isDeleted?: boolean;
  logoutUntil?: Date | null;
  lastLogin?: Date | null;
  loginCount?: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
  tokenType?: 'access' | 'refresh' | null;
  managerProfileId?: string;
}

export type CurrentUserPayload = CurrentUser;
