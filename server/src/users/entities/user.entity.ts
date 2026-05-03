// ============================================================================
// USER ENTITY - Entités de base pour le module users
// ============================================================================

import { UserRole } from '@prisma/client';

export class UserEntity {
  id!: string;
  email!: string;
  firstName!: string;
  lastName!: string;
  phone!: string;
  role!: UserRole;
  isActive!: boolean;
  logoutUntil!: Date | null;
  lastLogout!: Date | null;
  logoutCount!: number;
  lastLogin!: Date | null;
  loginCount!: number;
  createdAt!: Date;
  updatedAt!: Date;
  avatarUrl!: string | null;
  avatarPublicId!: string | null;
}

export class UserWithPasswordEntity extends UserEntity {
  password!: string;
}

export class UserSafeEntity extends UserEntity {
  fullName!: string;
  canLogin!: boolean;
  isTemporarilyLoggedOut!: boolean;
}
