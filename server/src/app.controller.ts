import { Controller, Get } from '@nestjs/common';
import { Public } from '@/common/decorators/public.decorator';

@Controller()
export class AppController {
  constructor() {}

  @Public()
  @Get()
  getRoot() {
    return {
      message: "Bienvenue sur l'API SuGu",
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get('health')
  getHealth() {
    const memoryUsage = process.memoryUsage();
    
    return {
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: {
        seconds: Math.floor(process.uptime()),
        humanReadable: this.formatUptime(process.uptime()),
      },
      environment: process.env.NODE_ENV || 'development',
      version: {
        node: process.version,
        nest: process.env.npm_package_version || 'unknown',
      },
      memory: {
        rss: `${Math.round(memoryUsage.rss / 1024 / 1024)} MB`,
        heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)} MB`,
        heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)} MB`,
        external: `${Math.round(memoryUsage.external / 1024 / 1024)} MB`,
      },
      cpu: {
        usage: process.cpuUsage(),
        cores: require('os').cpus().length,
      },
      system: {
        platform: process.platform,
        arch: process.arch,
        hostname: require('os').hostname(),
        loadAverage: require('os').loadavg(),
        totalMemory: `${Math.round(require('os').totalmem() / 1024 / 1024)} MB`,
        freeMemory: `${Math.round(require('os').freemem() / 1024 / 1024)} MB`,
      },
    
    };
  }

  private formatUptime(seconds: number): string {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    const parts = [];
    if (days > 0) parts.push(`${days}j`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);
    
    return parts.join(' ');
  }

}
