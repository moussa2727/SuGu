import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { TokenPayload } from '../dto';
import { UsersService } from '@/users/users.service';
import { CurrentUser } from '@/interfaces/current-user.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(
    configService: ConfigService,
    private usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        JwtStrategy.extractJWTFromCookie,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: (configService.get<string>('JWT_SECRET') ||
        process.env.JWT_SECRET) as string,
    });
  }

  private static extractJWTFromCookie(this: void, req: Request): string | null {
    const cookies = req.cookies as { access_token?: string } | undefined;
    if (cookies?.access_token) {
      return cookies.access_token;
    }
    return null;
  }

  async validate(payload: TokenPayload): Promise<CurrentUser> {
    const startTime = Date.now();
    try {
      const user = await this.usersService.findById(payload.sub);

      if (!user) {
        this.logger.warn(
          `JWT validate -> 401 Utilisateur introuvable (${Date.now() - startTime}ms)`,
        );
        throw new UnauthorizedException('Utilisateur non trouvé');
      }

      if (!user.isActive) {
        this.logger.warn(
          `JWT validate -> 401 Compte désactivé  (${Date.now() - startTime}ms)`,
        );
        throw new UnauthorizedException('Compte désactivé');
      }

      if (user.logoutUntil && new Date() < user.logoutUntil) {
        this.logger.warn(
          `JWT validate -> 401 Compte suspendu  (${Date.now() - startTime}ms)`,
        );
        throw new UnauthorizedException('Compte temporairement verrouillé');
      }

      this.logger.debug(`JWT validate -> 200 (${Date.now() - startTime}ms)`);
      return {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        isActive: user.isActive,
        logoutUntil: user.logoutUntil,
        lastLogin: user.lastLogin,
        loginCount: user.loginCount,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        managerProfileId: payload.managerProfileId,
      };
    } catch (error) {
      if (!(error instanceof UnauthorizedException)) {
        this.logger.error(
          `JWT validate -> 500 (${Date.now() - startTime}ms): ${(error as Error).message}`,
        );
      }
      throw error;
    }
  }
}
