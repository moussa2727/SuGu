import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { multerConfig } from './multer.config';
import { ApiConsumes, ApiBody, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { RolesGuard } from '@/common/guards/roles.guard';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { CloudinaryService } from '@/common/cloudinary/cloudinary.service';
import { UsersService } from '@/users/users.service';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import type { CurrentUser as CurrentUserType } from '../interfaces/current-user.interface';

@ApiTags('upload')
@Controller('uploads')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class UploadController {
  private readonly logger = new Logger(UploadController.name);

  constructor(
    private readonly cloudinaryService: CloudinaryService,
    private readonly usersService: UsersService,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.CLIENT)
  @UseInterceptors(FileInterceptor('file', multerConfig))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Aucun fichier uploadé');

    const result = await this.cloudinaryService.uploadFile(file, {
      folder: 'documents',
    });

    return {
      message: 'Fichier uploadé avec succès',
      publicId: result.publicId,
      url: result.url,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  @Post('profile')
  @Roles(UserRole.ADMIN, UserRole.CLIENT)
  @UseInterceptors(FileInterceptor('avatar', multerConfig))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        avatar: { type: 'string', format: 'binary' },
      },
    },
  })
  async uploadProfilePicture(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: CurrentUserType,
  ) {
    this.logger.log(
      `Tentative d'upload de profil - Fichier: ${file?.originalname}, Taille: ${file?.size} bytes`,
    );

    if (!file) {
      this.logger.error('Aucune image uploadée');
      throw new BadRequestException('Aucune image uploadée');
    }

    this.logger.log(
      `Fichier reçu - Type: ${file.mimetype}, Taille: ${file.size} bytes`,
    );

    try {
      this.logger.log("Début de l'upload vers Cloudinary...");
      const result = await this.cloudinaryService.uploadFile(file, {
        folder: 'uploads/SuGu/profiles',
        transformations: [
          { width: 400, height: 400, crop: 'fill', gravity: 'face' },
          { quality: 'auto' },
          { fetch_format: 'auto' },
        ],
      });

      this.logger.log(
        `Upload réussi - Public ID: ${result.publicId}, URL: ${result.url}`,
      );

      // Sauvegarder l'avatar en base de données
      await this.usersService.updateAvatar(
        user.id,
        result.url,
        result.publicId,
      );

      return {
        message: 'Photo de profil uploadée avec succès',
        publicId: result.publicId,
        url: result.url,
      };
    } catch (error) {
      this.logger.error(
        `Erreur lors de l'upload: ${(error as Error).message}`,
        (error as Error).stack,
      );
      throw error;
    }
  }
}
