
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  // Adaptar los datos de PostgreSQL al formato del Frontend
  private formatProduct(product: any) {
    return {
      id: product.id,
      name: product.name,
      category: product.category.name,
      categoryId: product.categoryId,
      price: Number(product.price),
      oldPrice:
        product.oldPrice !== null
          ? Number(product.oldPrice)
          : null,
      stock: product.stock,
      rating: Number(product.rating),
      image: product.imageUrl,
      description: product.description,
      isActive: product.isActive,
    };
  }

  // GET: Consultar todos los productos activos
  async findAll() {
    const products = await this.prisma.product.findMany({
      where: {
        isActive: true,
      },
      include: {
        category: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return products.map((product) =>
      this.formatProduct(product),
    );
  }

  // GET: Consultar un producto por ID
  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
      },
    });

    if (!product || !product.isActive) {
      throw new NotFoundException(
        'Producto no encontrado',
      );
    }

    return this.formatProduct(product);
  }

  // POST: Crear un producto
  async create(createProductDto: CreateProductDto) {
    const category = await this.prisma.category.findUnique({
      where: {
        id: createProductDto.categoryId,
      },
    });

    if (!category) {
      throw new BadRequestException(
        'La categoría seleccionada no existe',
      );
    }

    const product = await this.prisma.product.create({
      data: {
        name: createProductDto.name,
        description: createProductDto.description,
        price: createProductDto.price,
        oldPrice: createProductDto.oldPrice ?? null,
        stock: createProductDto.stock ?? 0,
        imageUrl: createProductDto.imageUrl,
        rating: createProductDto.rating ?? 0,
        isActive: createProductDto.isActive ?? true,
        category: {
          connect: {
            id: createProductDto.categoryId,
          },
        },
      },
      include: {
        category: true,
      },
    });

    return this.formatProduct(product);
  }

  // PATCH: Actualizar un producto
  async update(
    id: string,
    updateProductDto: UpdateProductDto,
  ) {
    const existingProduct =
      await this.prisma.product.findUnique({
        where: { id },
      });

    if (!existingProduct || !existingProduct.isActive) {
      throw new NotFoundException(
        'Producto no encontrado',
      );
    }

    if (updateProductDto.categoryId) {
      const category =
        await this.prisma.category.findUnique({
          where: {
            id: updateProductDto.categoryId,
          },
        });

      if (!category) {
        throw new BadRequestException(
          'La categoría seleccionada no existe',
        );
      }
    }

    const data: Prisma.ProductUpdateInput = {};

    if (updateProductDto.name !== undefined) {
      data.name = updateProductDto.name;
    }

    if (updateProductDto.description !== undefined) {
      data.description = updateProductDto.description;
    }

    if (updateProductDto.price !== undefined) {
      data.price = updateProductDto.price;
    }

    if (updateProductDto.oldPrice !== undefined) {
      data.oldPrice = updateProductDto.oldPrice;
    }

    if (updateProductDto.stock !== undefined) {
      data.stock = updateProductDto.stock;
    }

    if (updateProductDto.imageUrl !== undefined) {
      data.imageUrl = updateProductDto.imageUrl;
    }

    if (updateProductDto.rating !== undefined) {
      data.rating = updateProductDto.rating;
    }

    if (updateProductDto.isActive !== undefined) {
      data.isActive = updateProductDto.isActive;
    }

    if (updateProductDto.categoryId !== undefined) {
      data.category = {
        connect: {
          id: updateProductDto.categoryId,
        },
      };
    }

    const updatedProduct =
      await this.prisma.product.update({
        where: { id },
        data,
        include: {
          category: true,
        },
      });

    return this.formatProduct(updatedProduct);
  }

  // DELETE: Desactivar un producto sin eliminarlo
  async remove(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product || !product.isActive) {
      throw new NotFoundException(
        'Producto no encontrado',
      );
    }

    await this.prisma.product.update({
      where: { id },
      data: {
        isActive: false,
      },
    });

    return {
      message: 'Producto desactivado correctamente',
      id,
    };
  }
}
