
require('dotenv/config');

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const categories = [
  {
    name: 'Tecnología',
    slug: 'tecnologia',
    description: 'Productos tecnológicos y dispositivos electrónicos.'
  },
  {
    name: 'Hogar',
    slug: 'hogar',
    description: 'Productos para el hogar y decoración.'
  },
  {
    name: 'Accesorios',
    slug: 'accesorios',
    description: 'Accesorios para uso personal.'
  },
  {
    name: 'Deporte',
    slug: 'deporte',
    description: 'Productos para deporte y actividad física.'
  }
];

const products = [
  {
    name: 'Audífonos inalámbricos',
    categorySlug: 'tecnologia',
    price: '129900.00',
    oldPrice: '159900.00',
    stock: 12,
    rating: '4.80',
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700',
    description: 'Audífonos modernos con sonido envolvente, diseño cómodo y conexión inalámbrica.'
  },
  {
    name: 'Reloj inteligente',
    categorySlug: 'tecnologia',
    price: '189900.00',
    oldPrice: '229900.00',
    stock: 8,
    rating: '4.90',
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700',
    description: 'Reloj inteligente con diseño elegante para acompañarte en tus actividades diarias.'
  },
  {
    name: 'Parlante portátil',
    categorySlug: 'tecnologia',
    price: '99900.00',
    oldPrice: null,
    stock: 15,
    rating: '4.70',
    imageUrl: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=700',
    description: 'Parlante compacto y portátil, ideal para escuchar tu música favorita.'
  },
  {
    name: 'Mochila urbana',
    categorySlug: 'accesorios',
    price: '119900.00',
    oldPrice: null,
    stock: 10,
    rating: '4.60',
    imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700',
    description: 'Mochila versátil con amplio espacio para transportar tus objetos personales.'
  },
  {
    name: 'Tenis deportivos',
    categorySlug: 'deporte',
    price: '199900.00',
    oldPrice: '249900.00',
    stock: 6,
    rating: '4.90',
    imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700',
    description: 'Calzado deportivo cómodo y ligero para tus entrenamientos y actividades.'
  },
  {
    name: 'Lámpara decorativa',
    categorySlug: 'hogar',
    price: '89900.00',
    oldPrice: null,
    stock: 9,
    rating: '4.50',
    imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=700',
    description: 'Lámpara de diseño contemporáneo para darle un toque especial a tus espacios.'
  },
  {
    name: 'Gafas de sol',
    categorySlug: 'accesorios',
    price: '79900.00',
    oldPrice: '99900.00',
    stock: 0,
    rating: '4.60',
    imageUrl: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=700',
    description: 'Gafas de sol con diseño moderno para complementar tu estilo.'
  },
  {
    name: 'Cafetera de diseño',
    categorySlug: 'hogar',
    price: '159900.00',
    oldPrice: null,
    stock: 5,
    rating: '4.80',
    imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=700',
    description: 'Una opción práctica para disfrutar de una buena taza de café en casa.'
  }
];

async function main() {
  console.log('Iniciando carga de datos de NovaShop...');

  // Crear o actualizar categorías
  for (const category of categories) {
    await prisma.category.upsert({
      where: {
        slug: category.slug
      },
      update: {
        name: category.name,
        description: category.description
      },
      create: category
    });
  }

  console.log('Categorías procesadas:', categories.length);

  // Crear o actualizar productos
  for (const product of products) {
    const category = await prisma.category.findUnique({
      where: {
        slug: product.categorySlug
      }
    });

    if (!category) {
      throw new Error(`No existe la categoría ${product.categorySlug}`);
    }

    const productData = {
      name: product.name,
      description: product.description,
      price: product.price,
      oldPrice: product.oldPrice,
      stock: product.stock,
      rating: product.rating,
      imageUrl: product.imageUrl,
      categoryId: category.id
    };

    const existingProduct = await prisma.product.findFirst({
      where: {
        name: product.name,
        categoryId: category.id
      }
    });

    if (existingProduct) {
      await prisma.product.update({
        where: {
          id: existingProduct.id
        },
        data: productData
      });
    } else {
      await prisma.product.create({
        data: productData
      });
    }
  }

  console.log('Productos procesados:', products.length);
  console.log('Carga inicial de NovaShop completada.');
}

main()
  .catch((error) => {
    console.error('Error durante la carga inicial:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
