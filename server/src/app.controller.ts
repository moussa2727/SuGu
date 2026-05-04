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
  @Get('api')
  getApiInfo() {
    return {
      name: 'SuGu API',
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      endpoints: {
        auth: '/api/auth',
        users: '/api/users',
        products: '/api/products',
        reviews: '/api/reviews',
        orders: '/api/orders',
        stock: '/api/stock',
        categories: '/api/categories',
        analytics: '/api/analytics',
        company: '/api/company',
        contacts: '/api/contacts',
        uploads: '/api/uploads',
      },
      documentation: '/api/docs',
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get('health')
  getHealth() {
    return {
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      memory: process.memoryUsage(),
      version: process.version,
    };
  }
}
