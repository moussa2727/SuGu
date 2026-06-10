import {
  Controller,
  Get,
  Post,
  Param,
  Delete,
  HttpCode,
  Logger,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { QueueService, QueueStatistics } from './queue.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { IdempotencyKey } from '@/common/decorators/idempotency.decorator';
import { IdempotencyService } from '@/common/services/idempotency.service';

@ApiTags('Queue Management')
@Controller('admin/queues')
@Roles(UserRole.ADMIN)
export class QueueController {
  private readonly logger = new Logger(QueueController.name);

  constructor(
    private readonly queueService: QueueService,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  @Get('all')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Obtenir les statistiques de toutes les queues' })
  @ApiResponse({
    status: 200,
    description: 'Statistiques des queues récupérées avec succès',
  })
  async getQueues(): Promise<QueueStatistics[]> {
    this.logger.log(`Récupération des statistiques de toutes les queues`);
    return await this.queueService.getAllQueues();
  }

  @Get(':name')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Obtenir les statistiques d'une queue spécifique" })
  @ApiResponse({
    status: 200,
    description: 'Statistiques de la queue récupérées avec succès',
  })
  async getQueue(@Param('name') name: string): Promise<QueueStatistics> {
    this.logger.log(`Récupération des statistiques de la queue ${name}`);
    const stats = await this.queueService.getQueueByName(name);
    if (!stats) {
      throw new Error(`Queue ${name} not found`);
    }
    return stats;
  }

  @Post(':name/pause')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doubles pauses",
    required: true,
  })
  @ApiOperation({ summary: 'Mettre en pause une queue' })
  @ApiResponse({ status: 200, description: 'Queue mise en pause avec succès' })
  async pauseQueue(
    @Param('name') name: string,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `pause-queue:${name}`,
      idempotencyKey,
      async () => {
        this.logger.log(`Mise en pause de la queue ${name}`);
        await this.queueService.pauseQueue(name);
        return { message: `Queue ${name} paused` };
      },
    );
  }

  @Post(':name/resume')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doubles reprises",
    required: true,
  })
  @ApiOperation({ summary: 'Reprendre une queue' })
  @ApiResponse({ status: 200, description: 'Queue reprise avec succès' })
  async resumeQueue(
    @Param('name') name: string,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `resume-queue:${name}`,
      idempotencyKey,
      async () => {
        this.logger.log(`Reprise de la queue ${name}`);
        await this.queueService.resumeQueue(name);
        return { message: `Queue ${name} resumed` };
      },
    );
  }

  @Delete(':name/clean')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiHeader({
    name: 'idempotency-key',
    description: "Clé d'idempotence (UUID) pour éviter les doubles nettoyages",
    required: true,
  })
  @ApiOperation({ summary: 'Nettoyer une queue' })
  @ApiResponse({ status: 200, description: 'Queue nettoyée avec succès' })
  async cleanQueue(
    @Param('name') name: string,
    @IdempotencyKey() idempotencyKey: string,
  ) {
    return this.idempotencyService.execute(
      `clean-queue:${name}`,
      idempotencyKey,
      async () => {
        this.logger.log(`Nettoyage de la queue ${name}`);
        const cleaned = await this.queueService.cleanQueue(name, 'completed');
        await this.queueService.cleanQueue(name, 'failed');
        return { message: `Queue ${name} cleaned`, cleaned };
      },
    );
  }
}
