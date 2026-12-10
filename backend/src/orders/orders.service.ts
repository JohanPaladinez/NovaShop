
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import {
  Prisma,
  OrderStatus,
  UserRole,
} from '@prisma/client';

import { randomBytes } from 'node:crypto';

import { PrismaService } from '../prisma/prisma.service';

import { CreateOrderDto } from './dto/create-order.dto';

// ==========================================
// TIPOS Y CONFIGURACION
// ==========================================

interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

const orderInclude = {
  items: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} satisfies Prisma.OrderInclude;

type OrderWithDetails = Prisma.OrderGetPayload<{
  include: typeof orderInclude;
}>;

// ==========================================
// SERVICIO DE PEDIDOS
// ==========================================

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // ========================================
  // GENERAR NUMERO UNICO DE PEDIDO
  // ========================================

  private generateOrderNumber(): string {
    const timestamp = Date.now();

    const random = randomBytes(4)
      .toString('hex')
      .toUpperCase();

    return `NS-${timestamp}-${random}`;
  }

  // ========================================
  // FORMATEAR RESPUESTA
  // ========================================

  private formatOrder(order: OrderWithDetails) {
    return {
      ...order,

      total: Number(order.total),

      items: order.items.map((item) => ({
        ...item,
        unitPrice: Number(item.unitPrice),
      })),
    };
  }

  // ========================================
  // CREAR PEDIDO
  // ========================================

  async create(
    user: AuthenticatedUser,
    dto: CreateOrderDto,
  ) {
    if (user.role !== UserRole.CLIENT) {
      throw new BadRequestException(
        'Solo los clientes pueden realizar pedidos.',
      );
    }

    if (
      !Array.isArray(dto.items) ||
      dto.items.length === 0
    ) {
      throw new BadRequestException(
        'El pedido debe contener al menos un producto.',
      );
    }

    const productIds = dto.items.map(
      (item) => item.productId,
    );

    if (
      new Set(productIds).size !== productIds.length
    ) {
      throw new BadRequestException(
        'No se permiten productos duplicados.',
      );
    }

    try {
      const order = await this.prisma.$transaction(
        async (tx) => {

          // 1. CONSULTAR PRODUCTOS ACTIVOS

          const products = await tx.product.findMany({
            where: {
              id: {
                in: productIds,
              },
              isActive: true,
            },
          });

          if (products.length !== productIds.length) {
            throw new BadRequestException(
              'Uno o más productos no existen o están inactivos.',
            );
          }

          const productMap = new Map(
            products.map((product) => [
              product.id,
              product,
            ]),
          );

          // 2. CALCULAR TOTAL CON PRECIOS DE BD

          let total = new Prisma.Decimal(0);

          const orderItems = [];

          for (const item of dto.items) {

            if (
              !Number.isInteger(item.quantity) ||
              item.quantity < 1 ||
              item.quantity > 100
            ) {
              throw new BadRequestException(
                'Cantidad de producto no válida.',
              );
            }

            const product = productMap.get(
              item.productId,
            );

            if (!product) {
              throw new BadRequestException(
                'Producto no encontrado.',
              );
            }

            if (product.stock < item.quantity) {
              throw new ConflictException(
                `Existencias insuficientes para ${product.name}.`,
              );
            }

            // 3. RESERVAR INVENTARIO ATOMICAMENTE

            const reservation = await tx.product.updateMany({
              where: {
                id: product.id,
                isActive: true,
                stock: {
                  gte: item.quantity,
                },
                price: product.price,
              },

              data: {
                stock: {
                  decrement: item.quantity,
                },
              },
            });

            if (reservation.count !== 1) {
              throw new ConflictException(
                `El stock o el precio de ${product.name} cambió. Actualiza el catálogo e intenta nuevamente.`,
              );
            }

            // 4. CALCULAR PRECIO Y SUBTOTAL

            const subtotal = product.price.mul(
              item.quantity,
            );

            total = total.plus(subtotal);

            // 5. GUARDAR COPIA DEL PRODUCTO COMPRADO

            orderItems.push({
              productId: product.id,
              productName: product.name,
              unitPrice: product.price,
              quantity: item.quantity,
            });
          }

          // 6. CREAR PEDIDO Y SUS DETALLES

          return tx.order.create({
            data: {
              orderNumber: this.generateOrderNumber(),

              userId: user.id,

              customerName: user.name,
              customerEmail: user.email,

              phone: dto.phone,
              city: dto.city,
              address: dto.address,
              notes: dto.notes ?? null,

              total,

              items: {
                create: orderItems,
              },
            },

            include: orderInclude,
          });
        },

        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,
        },
      );

      return {
        message: 'Pedido creado correctamente.',
        order: this.formatOrder(order),
      };

    } catch (error) {

      // CONFLICTO POR TRANSACCIONES SIMULTANEAS

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException(
          'La operación tuvo un conflicto con otra compra. Intenta nuevamente.',
        );
      }

      throw error;
    }
  }

  // ========================================
  // CONSULTAR PEDIDOS
  // ========================================

  async findAll(user: AuthenticatedUser) {

    const where =
      user.role === UserRole.ADMIN
        ? {}
        : { userId: user.id };

    const orders = await this.prisma.order.findMany({
      where,

      include: orderInclude,

      orderBy: {
        createdAt: 'desc',
      },
    });

    return orders.map((order) =>
      this.formatOrder(order),
    );
  }

  // ========================================
  // CONSULTAR PEDIDO POR ID
  // ========================================

  async findOne(
    id: string,
    user: AuthenticatedUser,
  ) {
    const order = await this.prisma.order.findUnique({
      where: {
        id,
      },

      include: orderInclude,
    });

    if (
      !order ||
      (
        user.role !== UserRole.ADMIN &&
        order.userId !== user.id
      )
    ) {
      throw new NotFoundException(
        'Pedido no encontrado.',
      );
    }

    return this.formatOrder(order);
  }

  // ========================================
  // ACTUALIZAR ESTADO DEL PEDIDO
  // ========================================

  async updateStatus(
    id: string,
    status: OrderStatus,
  ) {
    const allowedTransitions: Record<
      OrderStatus,
      OrderStatus[]
    > = {
      PENDING: [
        OrderStatus.CONFIRMED,
        OrderStatus.CANCELLED,
      ],

      CONFIRMED: [
        OrderStatus.SHIPPED,
        OrderStatus.CANCELLED,
      ],

      SHIPPED: [
        OrderStatus.DELIVERED,
      ],

      DELIVERED: [],

      CANCELLED: [],
    };

    try {
      const order = await this.prisma.$transaction(
        async (tx) => {

          // 1. CONSULTAR PEDIDO

          const existing = await tx.order.findUnique({
            where: {
              id,
            },

            include: {
              items: true,
            },
          });

          if (!existing) {
            throw new NotFoundException(
              'Pedido no encontrado.',
            );
          }

          if (existing.status === status) {
            return tx.order.findUniqueOrThrow({
              where: { id },
              include: orderInclude,
            });
          }

          // 2. VALIDAR TRANSICION

          if (
            !allowedTransitions[existing.status].includes(
              status,
            )
          ) {
            throw new BadRequestException(
              `No se permite cambiar de ${existing.status} a ${status}.`,
            );
          }

          // 3. RESTAURAR INVENTARIO SI SE CANCELA

          if (status === OrderStatus.CANCELLED) {

            for (const item of existing.items) {

              await tx.product.update({
                where: {
                  id: item.productId,
                },

                data: {
                  stock: {
                    increment: item.quantity,
                  },
                },
              });
            }
          }

          // 4. ACTUALIZAR ESTADO

          const updated = await tx.order.updateMany({
            where: {
              id,
              status: existing.status,
            },

            data: {
              status,
            },
          });

          if (updated.count !== 1) {
            throw new ConflictException(
              'El pedido fue modificado por otra operación.',
            );
          }

          // 5. DEVOLVER PEDIDO ACTUALIZADO

          return tx.order.findUniqueOrThrow({
            where: {
              id,
            },

            include: orderInclude,
          });
        },

        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,
        },
      );

      return {
        message: 'Estado del pedido actualizado correctamente.',
        order: this.formatOrder(order),
      };

    } catch (error) {

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException(
          'El pedido tuvo una modificación simultánea. Intenta nuevamente.',
        );
      }

      throw error;
    }
  }
}
