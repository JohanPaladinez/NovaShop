
import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('db')
  async checkDatabase() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;

      return {
        status: 'ok',
        application: 'NovaShop API',
        database: 'connected',
        message: 'Conexión con PostgreSQL exitosa',
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        application: 'NovaShop API',
        database: 'disconnected',
        message: 'No fue posible conectar con PostgreSQL',
      });
    }
  }
}

