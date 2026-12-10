
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Prisma } from '@prisma/client';

type CategoryWithCount = Prisma.CategoryGetPayload<{
  include: {
    _count: {
      select: {
        products: true;
      };
    };
  };
}>;

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  // Adaptar los datos de la categoría
  private formatCategory(category: CategoryWithCount) {
    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      productsCount: category._count.products,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }

  // Manejar errores de restricciones de PostgreSQL
  private handlePrismaError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException(
          'Ya existe una categoría con ese nombre o slug.',
        );
      }

      if (error.code === 'P2003') {
        throw new ConflictException(
          'No se puede eliminar la categoría porque tiene productos relacionados.',
        );
      }
    }

    throw error;
  }

  // GET: Consultar todas las categorías
  async findAll() {
    const categories = await this.prisma.category.findMany({
      include: {
        _count: {
          select: {
            products: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    return categories.map((category) =>
      this.formatCategory(category),
    );
  }

  // GET: Consultar una categoría por ID
  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(
        'Categoría no encontrada.',
      );
    }

    return this.formatCategory(category);
  }

  // POST: Crear una categoría
  async create(createCategoryDto: CreateCategoryDto) {
    try {
      const category = await this.prisma.category.create({
        data: {
          name: createCategoryDto.name,
          slug: createCategoryDto.slug,
          description: createCategoryDto.description,
        },
        include: {
          _count: {
            select: {
              products: true,
            },
          },
        },
      });

      return this.formatCategory(category);
    } catch (error) {
      return this.handlePrismaError(error);
    }
  }

  // PATCH: Actualizar una categoría
  async update(
    id: string,
    updateCategoryDto: UpdateCategoryDto,
  ) {
    const existingCategory =
      await this.prisma.category.findUnique({
        where: { id },
      });

    if (!existingCategory) {
      throw new NotFoundException(
        'Categoría no encontrada.',
      );
    }

    try {
      const category = await this.prisma.category.update({
        where: { id },
        data: {
          name: updateCategoryDto.name,
          slug: updateCategoryDto.slug,
          description: updateCategoryDto.description,
        },
        include: {
          _count: {
            select: {
              products: true,
            },
          },
        },
      });

      return this.formatCategory(category);
    } catch (error) {
      return this.handlePrismaError(error);
    }
  }

  // DELETE: Eliminar una categoría
  async remove(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException(
        'Categoría no encontrada.',
      );
    }

    // Proteger las categorías que tienen productos
    if (category._count.products > 0) {
      throw new ConflictException(
        'No se puede eliminar esta categoría porque tiene productos asociados.',
      );
    }

    try {
      await this.prisma.category.delete({
        where: { id },
      });

      return {
        message: 'Categoría eliminada correctamente.',
        id,
      };
    } catch (error) {
      return this.handlePrismaError(error);
    }
  }
}
