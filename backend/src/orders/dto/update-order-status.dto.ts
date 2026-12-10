
import {
  IsEnum,
} from 'class-validator';

import { OrderStatus } from '@prisma/client';

// ==========================================
// ACTUALIZACION DEL ESTADO DEL PEDIDO
// ==========================================

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;
}
