// ============================================================================
// USER RESPONSE DTO - Pour les réponses API du module users
// ============================================================================

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class UserResponseDto {
  @ApiProperty({ example: '123e4567-e89b-1-2d3-a456-426614174000' })
  id!: string;

  @ApiProperty({ example: 'Jean' })
  firstName!: string;

  @ApiProperty({ example: 'Dupont' })
  lastName!: string;

  @ApiProperty({ example: 'Jean Dupont' })
  fullName!: string;

  @ApiProperty({ example: 'jean.dupont@example.com' })
  email!: string;

  @ApiProperty({ example: '+33 6 12 34 56 78' })
  phone!: string;

  @ApiProperty({ enum: UserRole, example: UserRole.CLIENT })
  role!: UserRole;

  @ApiProperty({ example: true })
  isActive!: boolean;

  @ApiProperty({ example: true })
  canLogin!: boolean;

  @ApiProperty({ example: false })
  isTemporarilyLoggedOut!: boolean;

  @ApiPropertyOptional({ example: null, nullable: true })
  logoutUntil?: Date | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  lastLogout?: Date | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  lastLogin?: Date | null;

  @ApiProperty({ example: 5 })
  loginCount!: number;

  @ApiProperty({ example: 2 })
  logoutCount!: number;

  @ApiPropertyOptional({
    example: 'https://cloudinary.com/avatar.jpg',
    nullable: true,
  })
  avatarUrl?: string | null;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  updatedAt!: Date;
}

export class UsersListResponseDto {
  @ApiProperty({ type: [UserResponseDto] })
  data!: UserResponseDto[];

  @ApiProperty({ example: 100 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  limit!: number;
}

export class UserStatsResponseDto {
  @ApiProperty({ example: 150 })
  total!: number;

  @ApiProperty({ example: 120 })
  active!: number;

  @ApiProperty({ example: 30 })
  inactive!: number;

  @ApiProperty({ example: 2 })
  admin!: number;

  @ApiProperty({ example: 100 })
  client!: number;

  @ApiProperty({ example: 48 })
  manager!: number;

  @ApiProperty({ example: 25 })
  createdLast30Days!: number;

  @ApiProperty({ example: 80 })
  activeLast30Days!: number;
}

export class UserSearchResultDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id!: string;

  @ApiProperty({ example: 'jean.dupont@example.com' })
  email!: string;

  @ApiProperty({ example: 'Jean' })
  firstName!: string;

  @ApiProperty({ example: 'Dupont' })
  lastName!: string;

  @ApiProperty({ example: 'Jean Dupont' })
  fullName!: string;

  @ApiProperty({ example: '+33612345678' })
  phone!: string;

  @ApiProperty({ enum: UserRole, example: UserRole.CLIENT })
  role!: UserRole;

  @ApiProperty({ example: true })
  isActive!: boolean;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt!: Date;
}

export class UserSessionResponseDto {
  @ApiProperty({ example: 'session-123' })
  id!: string;

  @ApiProperty({ example: 'sess_123456789' })
  sessionId!: string;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  lastActivity!: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2024-01-22T10:30:00.000Z' })
  expiresAt!: Date;

  @ApiPropertyOptional({ example: '192.168.1.1', nullable: true })
  ipAddress?: string | null;

  @ApiPropertyOptional({ example: 'Mozilla/5.0...', nullable: true })
  userAgent?: string | null;

  @ApiPropertyOptional({
    type: 'object',
    nullable: true,
    additionalProperties: true,
    description: "Informations sur l'appareil utilisé",
  })
  deviceInfo?: Record<string, unknown> | null;
}

export class UserActivityResponseDto {
  @ApiProperty({ type: 'array' })
  data!: Array<{
    id: string;
    loginAt: Date;
    logoutAt: Date | null;
    ipAddress: string | null;
    userAgent: string | null;
    successful: boolean;
    failureReason: string | null;
  }>;

  @ApiProperty({
    example: {
      total: 50,
      page: 1,
      limit: 20,
      totalPages: 3,
    },
  })
  meta!: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export class UserExportDataDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: false,
    description: 'Profil utilisateur complet',
  })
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

  @ApiProperty({
    type: 'object',
    additionalProperties: false,
    description: 'Profil utilisateur complet',
  })
  statistics!: {
    loginCount: number;
    lastLogin: Date | null;
    contactCount: number;
  };

  @ApiProperty({ type: 'array' })
  sessions!: Array<{
    createdAt: Date;
    lastActivity: Date;
    ipAddress: string | null;
    userAgent: string | null;
  }>;

  @ApiProperty({ type: 'array' })
  contacts!: Array<{
    message: string;
    adminResponse: string | null;
    createdAt: Date;
  }>;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  exportDate!: Date;
}
