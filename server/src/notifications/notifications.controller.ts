// src/modules/notifications/notifications.controller.ts
import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  Body,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from '@/notifications/notifications.service';
import {
  CreateNotificationDto,
  MarkReadDto,
  NotificationQueryDto,
  UpdateNotificationDto,
} from '@/notifications/dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: 'Créer une notification' })
  async create(@Body() createNotificationDto: CreateNotificationDto) {
    return this.notificationsService.create(createNotificationDto);
  }

  @Get()
  @ApiOperation({ summary: 'Mes notifications' })
  async findAll(
    @Query() query: NotificationQueryDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.notificationsService.findAll(
      user.id,
      { page: query.page || 1, limit: query.limit || 10 },
      query.unreadOnly,
    );
  }

  @Get('non-lues')
  @ApiOperation({ summary: 'Compter les notifications non lues' })
  async countUnread(@CurrentUser() user: { id: string }) {
    return this.notificationsService.countUnread(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Récupérer une notification' })
  async findOne(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.notificationsService.findOne(id, user.id);
  }

  @Patch('lire-toutes')
  @ApiOperation({ summary: 'Marquer toutes comme lues' })
  async markAllAsRead(@CurrentUser() user: { id: string }) {
    return this.notificationsService.markAllAsRead(user.id);
  }

  @Patch(':id/lire')
  @ApiOperation({ summary: 'Marquer une notification comme lue' })
  async markAsRead(
    @Param('id') id: string,
    @Body() markReadDto: MarkReadDto,
    @CurrentUser() user: { id: string },
  ) {
    if (markReadDto.all) {
      return this.notificationsService.markAllAsRead(user.id);
    }
    return this.notificationsService.markAsRead(id, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Mettre à jour une notification' })
  async update(
    @Param('id') id: string,
    @Body() updateNotificationDto: UpdateNotificationDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.notificationsService.update(id, updateNotificationDto, user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Supprimer une notification' })
  async remove(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.notificationsService.remove(id, user.id);
  }

  @Delete()
  @ApiOperation({ summary: 'Supprimer toutes les notifications' })
  async removeAll(@CurrentUser() user: { id: string }) {
    return this.notificationsService.removeAll(user.id);
  }
}
