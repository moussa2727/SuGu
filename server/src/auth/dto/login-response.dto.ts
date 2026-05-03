import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class LoginResponseDto {
  @ApiProperty({ description: "Token d'accès JWT" })
  access_token!: string;

  @ApiProperty({ example: 'Bearer' })
  token_type!: string;

  @ApiProperty({ example: 900 })
  expires_in!: number;

  @ApiProperty({ required: false })
  refresh_token?: string;

  @ApiProperty({ example: false })
  remember_me!: boolean;

  @ApiProperty({
    type: 'object',
    properties: {
      id: { type: 'string' },
      email: { type: 'string' },
      firstName: { type: 'string' },
      lastName: { type: 'string' },
      fullName: { type: 'string' },
      phone: { type: 'string' },
      role: { enum: Object.values(UserRole) },
      isActive: { type: 'boolean' },
      canLogin: { type: 'boolean' },
      isTemporarilyLoggedOut: { type: 'boolean' },
      logoutUntil: { type: 'string', nullable: true },
      lastLogin: { type: 'string', nullable: true },
      loginCount: { type: 'number' },
    },
  })
  user!: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    fullName: string;
    phone: string;
    role: UserRole;
    isActive: boolean;
    canLogin: boolean;
    isTemporarilyLoggedOut: boolean;
    logoutUntil: Date | null;
    lastLogin: Date | null;
    loginCount: number;
  };
}
