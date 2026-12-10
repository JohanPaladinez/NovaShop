
import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { Prisma, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

// Campos permitidos en las respuestas.
// Nunca se devuelve passwordHash.
const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // ==========================================
  // CREAR USUARIO
  // ==========================================

  async create(dto: CreateUserDto) {
    const name = dto.name.trim();
    const email = dto.email.trim().toLowerCase();

    if (!name) {
      throw new BadRequestException(
        'El nombre es obligatorio.',
      );
    }

    // bcrypt admite hasta 72 bytes.
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new BadRequestException(
        'La contraseña supera el límite permitido.',
      );
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException(
        'Ya existe un usuario con ese correo electrónico.',
      );
    }

    // Encriptar la contraseña.
    const passwordHash = await bcrypt.hash(
      dto.password,
      12,
    );

    try {
      return await this.prisma.user.create({
        data: {
          name,
          email,
          passwordHash,
          role: UserRole.CLIENT,
        },
        select: publicUserSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'El correo electrónico ya está registrado.',
        );
      }

      throw error;
    }
  }

  // ==========================================
  // CONSULTAR TODOS LOS USUARIOS
  // ==========================================

  async findAll() {
    return this.prisma.user.findMany({
      select: publicUserSelect,
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // ==========================================
  // CONSULTAR USUARIO POR ID
  // ==========================================

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: publicUserSelect,
    });

    if (!user) {
      throw new NotFoundException(
        'Usuario no encontrado.',
      );
    }

    return user;
  }

  // ==========================================
  // ACTUALIZAR USUARIO
  // ==========================================

  async update(id: string, dto: UpdateUserDto) {
    const data: Prisma.UserUpdateInput = {};

    if (dto.name !== undefined) {
      const name = dto.name.trim();

      if (!name) {
        throw new BadRequestException(
          'El nombre no puede estar vacío.',
        );
      }

      data.name = name;
    }

    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();

      const existingUser = await this.prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });

      if (existingUser && existingUser.id !== id) {
        throw new ConflictException(
          'El correo electrónico ya está registrado.',
        );
      }

      data.email = email;
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException(
        'Debes proporcionar al menos un campo para actualizar.',
      );
    }

    try {
      return await this.prisma.user.update({
        where: { id },
        data,
        select: publicUserSelect,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException(
            'El correo electrónico ya está registrado.',
          );
        }

        if (error.code === 'P2025') {
          throw new NotFoundException(
            'Usuario no encontrado.',
          );
        }
      }

      throw error;
    }
  }

  // ==========================================
  // ELIMINAR USUARIO
  // ==========================================

  async remove(id: string) {
    try {
      const deletedUser = await this.prisma.user.delete({
        where: { id },
        select: { id: true },
      });

      return {
        message: 'Usuario eliminado correctamente.',
        id: deletedUser.id,
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2003') {
          throw new ConflictException(
            'No se puede eliminar el usuario porque tiene pedidos asociados.',
          );
        }

        if (error.code === 'P2025') {
          throw new NotFoundException(
            'Usuario no encontrado.',
          );
        }
      }

      throw error;
    }
  }
}
