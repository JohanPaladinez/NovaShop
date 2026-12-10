
require('dotenv/config');

const { PrismaClient, UserRole } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const name = (process.env.ADMIN_NAME || '').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  // Validar datos
  if (!name || !email || !password) {
    throw new Error(
      'Debes configurar ADMIN_NAME, ADMIN_EMAIL y ADMIN_PASSWORD.'
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('El correo electrónico no es válido.');
  }

  if (password.length < 12) {
    throw new Error('La contraseña debe tener al menos 12 caracteres.');
  }

  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('La contraseña supera los 72 bytes permitidos por bcrypt.');
  }

  // Permitir únicamente la inicialización del primer administrador
  const existingAdmin = await prisma.user.findFirst({
    where: {
      role: UserRole.ADMIN,
    },
    select: {
      id: true,
      email: true,
    },
  });

  if (existingAdmin) {
    throw new Error(
      `Ya existe un administrador: ${existingAdmin.email}. No se creó otro.`
    );
  }

  // Evitar convertir una cuenta existente en administrador
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    throw new Error(
      'Este correo ya pertenece a un usuario. No se modificó su rol.'
    );
  }

  // Cifrar contraseña
  const passwordHash = await bcrypt.hash(password, 12);

  // Crear administrador
  const admin = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: UserRole.ADMIN,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  console.log('\nAdministrador creado correctamente.');
  console.log(admin);
}

main()
  .catch((error) => {
    console.error('\nError:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
