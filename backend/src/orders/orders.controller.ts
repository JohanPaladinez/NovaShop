
import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from '@nestjs/common';

import { UserRole } from '@prisma/client';

import { OrdersService } from './orders.service';

import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

// ==========================================
// TIPO DE USUARIO AUTENTICADO
// ==========================================

interface AuthenticatedRequest {
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
}

// ==========================================
// CONTROLADOR DE PEDIDOS
// ==========================================

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {

  constructor(
    private readonly ordersService: OrdersService,
  ) {}

  // ========================================
  // CREAR PEDIDO
  // POST /api/orders
  // SOLO CLIENTES
  // ========================================

  @Post()
  @Roles(UserRole.CLIENT)
  create(
    @Req() req: AuthenticatedRequest,
    @Body() createOrderDto: CreateOrderDto,
  ) {
    return this.ordersService.create(
      req.user,
      createOrderDto,
    );
  }

  // ========================================
  // CONSULTAR PEDIDOS
  // GET /api/orders
  // CLIENTE: SUS PEDIDOS
  // ADMIN: TODOS LOS PEDIDOS
  // ========================================

  @Get()
  @Roles(UserRole.CLIENT, UserRole.ADMIN)
  findAll(
    @Req() req: AuthenticatedRequest,
  ) {
    return this.ordersService.findAll(
      req.user,
    );
  }

  // ========================================
  // CONSULTAR PEDIDO POR ID
  // GET /api/orders/:id
  // PROPIETARIO O ADMINISTRADOR
  // ========================================

  @Get(':id')
  @Roles(UserRole.CLIENT, UserRole.ADMIN)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.ordersService.findOne(
      id,
      req.user,
    );
  }

  // ========================================
  // ACTUALIZAR ESTADO DEL PEDIDO
  // PATCH /api/orders/:id/status
  // SOLO ADMINISTRADORES
  // ========================================

  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateOrderStatusDto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(
      id,
      updateOrderStatusDto.status,
    );
  }
}
