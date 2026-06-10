import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Res,
  Req,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import type { Request as ExpressRequest, Response } from 'express';

// Guards
import { LocalAuthGuard } from '@/common/guards/local-auth.guard';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RefreshTokenGuard } from '@/common/guards/refresh-token.guard';
import { RolesGuard } from '@/common/guards/roles.guard';

// Décorateurs
import { Public } from '@/common/decorators/public.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

// Types
import type { CurrentUser as CurrentUserType } from '@/interfaces/current-user.interface';
import { UserRole } from '@prisma/client';

// DTOs
import {
  RegisterDto,
  LoginDto,
  ResetPasswordDto,
  ChangePasswordDto,
  ForgotPasswordDto,
  LogoutDto,
  RefreshTokenDto,
  LoginResponseDto,
} from './dto';

// Service
import { AuthService } from './auth.service';
import { AuthConstants } from '@/common/constants/auth.constants';

declare module 'express' {
  interface Request {
    cookies: {
      [key: string]: string | undefined;
      access_token?: string;
      refresh_token?: string;
    };
  }
}

interface RequestWithCookies extends ExpressRequest {
  cookies: {
    access_token?: string;
    refresh_token?: string;
    [key: string]: string | undefined;
  };
}

@ApiTags('auth')
@Controller('')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  private readonly cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
  };

  constructor(private readonly authService: AuthService) {}

  // ==========================================================================
  // SECTION 1: ROUTES PUBLIQUES
  // ==========================================================================

  @Public()
  @Post('auth/register')
  @ApiOperation({ summary: "Inscription d'un nouvel utilisateur" })
  @ApiResponse({ status: 201, description: 'Utilisateur créé' })
  @ApiResponse({ status: 400, description: 'Données invalides' })
  @ApiResponse({ status: 409, description: 'Email déjà utilisé' })
  async register(@Body() registerDto: RegisterDto) {
    this.logger.log('POST /auth/register');
    return this.authService.register(registerDto);
  }

  @Public()
  @UseGuards(LocalAuthGuard)
  @Post('auth/login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Connexion utilisateur' })
  @ApiResponse({ status: 200, type: LoginResponseDto })
  async login(
    @Request() req: ExpressRequest & { user: CurrentUserType },
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponseDto> {
    this.logger.log('POST /auth/login');

    const loginResponse = await this.authService.login(
      req.user,
      loginDto.remember_me ?? false,
      { ip: req.ip, userAgent: req.headers['user-agent'] },
    );

    response.cookie('access_token', loginResponse.access_token, {
      ...this.cookieOptions,
      maxAge: AuthConstants.ACCESS_TOKEN_EXPIRATION_MS,
    });

    response.cookie('refresh_token', loginResponse.refresh_token, {
      ...this.cookieOptions,
      maxAge: loginResponse.remember_me
        ? AuthConstants.REMEMBER_ME_EXPIRATION_MS
        : AuthConstants.REFRESH_TOKEN_EXPIRATION_MS,
    });

    response.cookie('remember_me', String(loginResponse.remember_me), {
      ...this.cookieOptions,
      httpOnly: false,
      maxAge: loginResponse.remember_me
        ? AuthConstants.REMEMBER_ME_EXPIRATION_MS
        : AuthConstants.REFRESH_TOKEN_EXPIRATION_MS,
    });

    return loginResponse;
  }

  @Public()
  @UseGuards(RefreshTokenGuard)
  @Post('auth/refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rafraîchissement des tokens' })
  async refreshToken(
    @CurrentUser() user: CurrentUserType,
    @Body() refreshTokenDto: RefreshTokenDto,
    @Req() req: RequestWithCookies, //  Typage amélioré
    @Res({ passthrough: true }) response: Response,
  ) {
    this.logger.log('POST /auth/refresh');

    //  Version SIMPLIFIÉE : cookie-parser s'occupe de tout !
    const refreshToken =
      req.cookies.refresh_token ?? refreshTokenDto.refresh_token;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token manquant');
    }

    const result = await this.authService.refreshToken(user.id, refreshToken);

    // Mise à jour des cookies
    response.cookie('access_token', result.access_token, {
      ...this.cookieOptions,
      maxAge: AuthConstants.ACCESS_TOKEN_EXPIRATION_MS,
    });

    response.cookie('refresh_token', result.refresh_token, {
      ...this.cookieOptions,
      maxAge: result.rememberMe
        ? AuthConstants.REMEMBER_ME_EXPIRATION_MS
        : AuthConstants.REFRESH_TOKEN_EXPIRATION_MS,
    });

    response.cookie('remember_me', String(result.rememberMe), {
      ...this.cookieOptions,
      httpOnly: false,
      maxAge: result.rememberMe
        ? AuthConstants.REMEMBER_ME_EXPIRATION_MS
        : AuthConstants.REFRESH_TOKEN_EXPIRATION_MS,
    });

    return {
      message: 'Tokens rafraîchis',
      data: {
        refresh_token: result.refresh_token,
        access_token: result.access_token,
        remember_me: result.rememberMe,
        user: result.user,
      },
    };
  }

  @Public()
  @Post('auth/forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Demande de réinitialisation' })
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    this.logger.log('POST /auth/forgot-password');
    return this.authService.forgotPassword(forgotPasswordDto.email);
  }

  @Public()
  @Post('auth/reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Réinitialisation du mot de passe' })
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    this.logger.log('POST /auth/reset-password');
    return this.authService.resetPassword(
      resetPasswordDto.token,
      resetPasswordDto.new_password,
    );
  }

  // ==========================================================================
  // SECTION 2: ROUTES PROTECTEES
  // ==========================================================================

  @UseGuards(JwtAuthGuard)
  @Post('auth/logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Déconnexion' })
  async logout(
    @CurrentUser() user: CurrentUserType,
    @Body() logoutDto: LogoutDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.logger.log('POST /auth/logout');

    await this.authService.logout(user.id, logoutDto.refresh_token);

    response.clearCookie('access_token', this.cookieOptions);
    response.clearCookie('refresh_token', this.cookieOptions);

    return { message: 'Déconnexion réussie' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('auth/change-password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Changement de mot de passe' })
  async changePassword(
    @CurrentUser() user: CurrentUserType,
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    this.logger.log('POST /auth/change-password');
    return this.authService.changePassword(
      user.id,
      changePasswordDto.old_password,
      changePasswordDto.new_password,
    );
  }

  // ==========================================================================
  // SECTION 3: ROUTES ADMIN
  // ==========================================================================

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post('admin/auth/logout-all')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Déconnexion de toutes les sessions sauf l'admin (ADMIN)",
  })
  async logoutAll(@CurrentUser() user: CurrentUserType) {
    this.logger.log('POST /admin/auth/logout-all');

    const result = await this.authService.logoutAll(user.id);

    return result;
  }
}
