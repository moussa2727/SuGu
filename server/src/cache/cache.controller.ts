// ==================== FILE: cache/cache.controller.ts ====================
import {
  Controller,
  Get,
  Post,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { RedisService } from './redis.service';
import { CircuitBreakerService } from './circuit-breaker.service';
import { CacheWarmingService } from './cache-warming.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Cache Management')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/cache')
export class CacheController {
  constructor(
    private readonly redis: RedisService,
    private readonly circuit: CircuitBreakerService,
    private readonly warming: CacheWarmingService,
  ) {}

  @Get('health')
  @ApiOperation({ summary: 'Vérifier la santé du système de cache' })
  @ApiResponse({ status: 200, description: 'Santé du cache' })
  async getCacheHealth() {
    const cacheHealth = await this.redis.health();
    const warmingStatus = this.warming.getWarmingStatus();
    const circuitStats = this.circuit.getStats();

    return {
      cache: cacheHealth,
      warming: warmingStatus,
      circuits: circuitStats,
      timestamp: new Date(),
    };
  }

  @Get('circuits')
  @ApiOperation({ summary: 'Lister tous les circuits breakers' })
  @ApiResponse({ status: 200, description: 'Liste des circuits' })
  getAllCircuits() {
    return {
      circuits: this.circuit.getAllCircuits(),
      stats: this.circuit.getStats(),
      timestamp: new Date(),
    };
  }

  @Post('circuits/reset')
  @ApiOperation({ summary: 'Réinitialiser un circuit breaker' })
  @ApiQuery({ name: 'key', required: true, description: 'Clé du circuit' })
  @ApiResponse({ status: 200, description: 'Circuit réinitialisé' })
  @HttpCode(HttpStatus.OK)
  resetCircuit(@Query('key') key: string) {
    void this.circuit.forceClose(key);
    return {
      message: `Circuit ${key} réinitialisé`,
      timestamp: new Date(),
    };
  }

  @Post('circuits/open')
  @ApiOperation({ summary: 'Ouvrir un circuit breaker (force open)' })
  @ApiQuery({ name: 'key', required: true, description: 'Clé du circuit' })
  @ApiResponse({ status: 200, description: 'Circuit ouvert' })
  @HttpCode(HttpStatus.OK)
  openCircuit(@Query('key') key: string) {
    void this.circuit.forceOpen(key);
    return {
      message: `Circuit ${key} ouvert forcément`,
      timestamp: new Date(),
    };
  }

  @Post('warming')
  @ApiOperation({ summary: 'Déclencher le cache warming manuel' })
  @ApiResponse({ status: 200, description: 'Cache warming déclenché' })
  @HttpCode(HttpStatus.OK)
  async triggerWarming() {
    const result = await this.warming.performWarmup();
    return {
      message: 'Cache warming exécuté',
      result,
      timestamp: new Date(),
    };
  }

  @Post('warming/key')
  @ApiOperation({ summary: 'Réchauffer une clé spécifique' })
  @ApiQuery({ name: 'key', required: true, description: 'Clé à réchauffer' })
  @ApiResponse({ status: 200, description: 'Résultat du warming' })
  async warmupKey(@Query('key') key: string) {
    const success = await this.warming.warmupKey(key);
    return {
      key,
      success,
      message: success
        ? `Clé ${key} réchauffée avec succès`
        : `Échec du warming pour ${key}`,
      timestamp: new Date(),
    };
  }

  @Post('warming/user')
  @ApiOperation({ summary: "Réchauffer les données d'un utilisateur" })
  @ApiQuery({ name: 'userId', required: true, description: 'ID utilisateur' })
  @ApiResponse({ status: 200, description: 'Données utilisateur réchauffées' })
  async warmupUser(@Query('userId') userId: string) {
    await this.warming.warmupUserData(userId);
    return {
      userId,
      message: `Données utilisateur ${userId} réchauffées`,
      timestamp: new Date(),
    };
  }

  @Get('warming-status')
  @ApiOperation({ summary: 'Obtenir le statut du cache warming' })
  @ApiResponse({ status: 200, description: 'Statut du warming' })
  getWarmingStatus() {
    return {
      ...this.warming.getWarmingStatus(),
      timestamp: new Date(),
    };
  }

  @Delete('invalidate/products')
  @ApiOperation({ summary: 'Invalider le cache des produits' })
  @ApiResponse({ status: 200, description: 'Cache produits invalidé' })
  @HttpCode(HttpStatus.OK)
  async invalidateProducts() {
    const deleted = await this.redis.delPatterns(['products:*', 'produits:*']);
    return {
      message: 'Cache des produits invalidé',
      deletedCount: deleted,
      timestamp: new Date(),
    };
  }

  @Delete('invalidate/orders')
  @ApiOperation({ summary: 'Invalider le cache des commandes' })
  @ApiResponse({ status: 200, description: 'Cache commandes invalidé' })
  @HttpCode(HttpStatus.OK)
  async invalidateOrders() {
    const deleted = await this.redis.delPatterns(['orders:*', 'commandes:*']);
    return {
      message: 'Cache des commandes invalidé',
      deletedCount: deleted,
      timestamp: new Date(),
    };
  }

  @Delete('invalidate/users')
  @ApiOperation({ summary: 'Invalider le cache des utilisateurs' })
  @ApiResponse({ status: 200, description: 'Cache utilisateurs invalidé' })
  @HttpCode(HttpStatus.OK)
  async invalidateUsers() {
    const deleted = await this.redis.delPatterns([
      'user:*',
      'session:*',
      'stats:user:*',
    ]);
    return {
      message: 'Cache des utilisateurs invalidé',
      deletedCount: deleted,
      timestamp: new Date(),
    };
  }

  @Delete('invalidate/reviews')
  @ApiOperation({ summary: 'Invalider le cache des avis' })
  @ApiResponse({ status: 200, description: 'Cache avis invalidé' })
  @HttpCode(HttpStatus.OK)
  async invalidateReviews() {
    const deleted = await this.redis.delPatterns(['reviews:*', 'avis:*']);
    return {
      message: 'Cache des avis invalidé',
      deletedCount: deleted,
      timestamp: new Date(),
    };
  }

  @Delete('invalidate/companies')
  @ApiOperation({ summary: 'Invalider le cache des entreprises' })
  @ApiResponse({ status: 200, description: 'Cache entreprises invalidé' })
  @HttpCode(HttpStatus.OK)
  async invalidateCompanies() {
    const deleted = await this.redis.delPatterns([
      'companies:*',
      'entreprises:*',
    ]);
    return {
      message: 'Cache des entreprises invalidé',
      deletedCount: deleted,
      timestamp: new Date(),
    };
  }

  @Delete('invalidate/all')
  @ApiOperation({ summary: 'Invalider tout le cache (DANGER!)' })
  @ApiResponse({ status: 200, description: 'Tout le cache invalidé' })
  @HttpCode(HttpStatus.OK)
  async invalidateAll() {
    const deleted = await this.redis.delPattern('*');
    return {
      message: ' Tout le cache a été invalidé',
      deletedCount: deleted,
      warning: 'Cette opération peut affecter les performances',
      timestamp: new Date(),
    };
  }

  @Get('stats')
  @ApiOperation({ summary: 'Obtenir des statistiques détaillées sur le cache' })
  @ApiResponse({ status: 200, description: 'Statistiques du cache' })
  async getCacheStats() {
    const health = await this.redis.health();
    const warming = this.warming.getWarmingStatus();
    const circuits = this.circuit.getStats();

    return {
      redis: {
        connected: health.connected,
        memory: health.memory,
        keys: health.keys,
      },
      warming: {
        isWarmingUp: warming.isWarmingUp,
        configsCount: warming.configsCount,
      },
      circuits: {
        total: circuits.total,
        healthy: circuits.healthy,
        open: circuits.open,
        halfOpen: circuits.halfOpen,
        healthPercentage: circuits.total
          ? Math.round((circuits.healthy / circuits.total) * 100)
          : 100,
      },
      timestamp: new Date(),
    };
  }

  @Post('emergency-reset')
  @ApiOperation({ summary: "Réinitialisation d'urgence de tous les circuits" })
  @ApiResponse({
    status: 200,
    description: "Réinitialisation d'urgence effectuée",
  })
  @HttpCode(HttpStatus.OK)
  async emergencyReset() {
    const allCircuits = this.circuit.getAllCircuits();
    for (const circuit of allCircuits) {
      if (circuit.state === 'OPEN' || circuit.state === 'HALF_OPEN') {
        void this.circuit.forceClose(circuit.key);
      }
    }

    const warmingResult = await this.warming.performWarmup();

    return {
      message: " Réinitialisation d'urgence effectuée",
      actions: [
        ' Tous les circuits breakers réinitialisés',
        ' Cache warming complet déclenché',
        ' Vérifier les logs pour détails',
      ],
      warmingResult,
      timestamp: new Date(),
    };
  }

  @Get('keys/:pattern')
  @ApiOperation({ summary: 'Lister les clés par pattern' })
  @ApiQuery({
    name: 'pattern',
    required: true,
    description: 'Pattern de recherche (ex: user:*)',
  })
  @ApiResponse({ status: 200, description: 'Liste des clés' })
  async getKeys(@Query('pattern') pattern: string) {
    const keys = await this.redis.getClient().keys(pattern);
    return {
      pattern,
      count: keys.length,
      keys: keys.slice(0, 100), // Limite à 100 clés
      timestamp: new Date(),
    };
  }
}
