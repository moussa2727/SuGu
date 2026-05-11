import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { Prisma, UserRole, User } from '@prisma/client';

@Injectable()
export class UsersRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: Prisma.UserCreateInput): Promise<User> {
    return this.prisma.user.create({
      data,
    });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    cursor?: Prisma.UserWhereUniqueInput;
    where?: Prisma.UserWhereInput;
    orderBy?: Prisma.UserOrderByWithRelationInput;
  }): Promise<User[]> {
    const { skip, take, cursor, where, orderBy } = params;
    return this.prisma.user.findMany({
      skip,
      take,
      cursor,
      where: {
        ...where,
        isDeleted: false,
      },
      orderBy,
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: {
        id,
        isDeleted: false,
      },
    });
  }

  async findByIdWithPassword(
    id: string,
  ): Promise<
    | (Omit<
        User,
        | 'managerProfile'
        | 'sessions'
        | 'refreshTokens'
        | 'resetTokens'
        | 'revokedTokens'
        | 'loginHistory'
        | 'reviews'
        | 'orders'
        | 'auditLogs'
        | 'cart'
      > & { password: string })
    | null
  > {
    return this.prisma.user.findFirst({
      where: {
        id,
        isDeleted: false,
      },
      select: {
        id: true,
        email: true,
        password: true, // Inclure le mot de passe
        role: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
        lastLogin: true,
        loginCount: true,
        lastLogout: true,
        logoutCount: true,
        logoutUntil: true,
        deactivatedByAdminId: true,
        deactivationReason: true,
        deactivatedAt: true,
        isDeleted: true,
        deletedAt: true,
        createdAt: true,
        updatedAt: true,
        avatarUrl: true,
        avatarPublicId: true,
      },
    });
  }

  async findByRole(role: UserRole): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: {
        role,
        isDeleted: false,
      },
    });
  }

 async findByEmail(email: string, includeDeleted: boolean = false): Promise<User | null> {
  return this.prisma.user.findFirst({
    where: {
      email: email.toLowerCase(),
      ...(includeDeleted ? {} : { isDeleted: false }),
    },
  });
}


  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: {
        email: email.toLowerCase(),
        isDeleted: false,
      },
    });
  }

 
async findByPhone(phone: string, includeDeleted: boolean = false): Promise<User | null> {
  return this.prisma.user.findFirst({
    where: {
      phone,
      ...(includeDeleted ? {} : { isDeleted: false }),
    },
  });
}

  async update(id: string, data: Prisma.UserUpdateInput): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });
  }

  async softDelete(id: string): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        isActive: false,
      },
    });
  }

  async hardDelete(id: string): Promise<User> {
    return this.prisma.user.delete({
      where: { id },
    });
  }

  async findManagerProfile(userId: string): Promise<{
    id: string;
    isActive: boolean;
    companyIsActive: boolean;
  } | null> {
    return this.prisma.managerProfile.findUnique({
      where: { userId },
      select: {
        id: true,
        isActive: true,
        companyIsActive: true,
      },
    });
  }

  async count(where?: Prisma.UserWhereInput): Promise<number> {
    return this.prisma.user.count({
      where: {
        ...where,
        isDeleted: false,
      },
    });
  }

  async incrementLoginCount(id: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: {
        loginCount: { increment: 1 },
      },
    });
  }

  /**
   * Batch update loginCount pour haute fréquence
   * Optimise les performances en cas de pic de connexions
   */
  async batchIncrementLoginCount(userIds: string[]): Promise<number> {
    const result = await this.prisma.user.updateMany({
      where: {
        id: { in: userIds },
      },
      data: {
        loginCount: { increment: 1 },
      },
    });
    return result.count;
  }

  async decrementLoginCount(id: string): Promise<void> {
    // Atomic: decrement only if count > 0 — avoids a read/write race condition
    // and removes the need for a prior findUnique call.
    await this.prisma.user.updateMany({
      where: { id, loginCount: { gt: 0 } },
      data: { loginCount: { decrement: 1 } },
    });
  }

  async incrementLogoutCount(id: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: {
        logoutCount: { increment: 1 },
      },
    });
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: {
        lastLogin: new Date(),
      },
    });
  }

  async updateLastLogout(id: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: {
        lastLogout: new Date(),
      },
    });
  }

  /**
   * Sauvegarde un hash bcrypt en base.
   *
   *  CONTRAT : ne reçoit QUE des hashs bcrypt (préfixe $2a$ ou $2b$).
   * Le hashage doit être fait en amont dans UsersService.updatePassword()
   * ou AuthService.register(). Ne jamais appeler cette méthode avec un mot
   * de passe en clair — la garde ci-dessous lèvera une erreur explicite.
   */
  async updatePassword(id: string, hashedPassword: string): Promise<void> {
    if (
      !hashedPassword.startsWith('$2a$') &&
      !hashedPassword.startsWith('$2b$')
    ) {
      throw new Error(
        "[UsersRepository.updatePassword] Reçu un mot de passe en clair au lieu d'un hash bcrypt. " +
          "Hashez le mot de passe dans UsersService avant d'appeler cette méthode.",
      );
    }
    await this.prisma.user.update({
      where: { id },
      data: {
        password: hashedPassword,
        updatedAt: new Date(),
      },
    });
  }

  async countNewUsersSince(date: Date): Promise<number> {
    return this.prisma.user.count({
      where: {
        createdAt: { gte: date },
        isDeleted: false,
      },
    });
  }

  async findAdmins(): Promise<User[]> {
    return this.prisma.user.findMany({
      where: {
        role: UserRole.ADMIN,
        isDeleted: false,
      },
    });
  }

  async findActiveSessionsCount(userId: string): Promise<number> {
    return this.prisma.session.count({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
    });
  }

  async bulkUpdateStatus(
    userIds: string[],
    isActive: boolean,
  ): Promise<number> {
    const result = await this.prisma.user.updateMany({
      where: {
        id: { in: userIds },
        isDeleted: false,
      },
      data: {
        isActive,
        updatedAt: new Date(),
      },
    });
    return result.count;
  }

  async search(query: string, limit: number = 10): Promise<User[]> {
    return this.prisma.user.findMany({
      where: {
        OR: [
          { email: { contains: query, mode: 'insensitive' } },
          { firstName: { contains: query, mode: 'insensitive' } },
          { lastName: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query } },
        ],
        isDeleted: false,
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
  }
}
