import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { disconnectDatabase, prisma } from '../src/config/db.js';

dotenv.config();

const CATEGORIES = [
  {
    name: 'Electronics',
    slug: 'electronics',
    description: 'Studio headphones, smartwatches, speakers, and cameras.',
  },
  {
    name: 'Workspace',
    slug: 'workspace',
    description: 'Mechanical keyboards, ergonomic chairs, and commuter packs.',
  },
  {
    name: 'Accessories',
    slug: 'accessories',
    description: 'Minimalist leather wallets and polarized eyewear.',
  },
  {
    name: 'Footwear',
    slug: 'footwear',
    description: 'Lightweight engineered knit running and everyday shoes.',
  },
  {
    name: 'Home & Living',
    slug: 'home-living',
    description: 'Architectural lighting and ceramic thermal drinkware.',
  },
];

const PRODUCTS = [
  {
    title: 'Aurelia Studio ANC Wireless Headphones',
    slug: 'aurelia-studio-anc-wireless-headphones',
    sku: 'AUR-AUD-001',
    categorySlug: 'electronics',
    price: 8999,
    compareAtPrice: 12999,
    brand: 'Aurelia Audio',
    description:
      'Hybrid active noise cancellation, 40mm custom neodymium drivers, and 45-hour battery life.',
    stockQuantity: 18,
    isFeatured: true,
  },
  {
    title: 'Chronos Pro AMOLED Smartwatch',
    slug: 'chronos-pro-amoled-smartwatch',
    sku: 'VEL-WTC-002',
    categorySlug: 'electronics',
    price: 6499,
    compareAtPrice: 8999,
    brand: 'Veloce Wear',
    description:
      '1.43-inch AMOLED sapphire display with dual-band GPS and 10-day battery endurance.',
    stockQuantity: 12,
    isFeatured: true,
  },
  {
    title: 'Kanso 75% Mechanical Keyboard',
    slug: 'kanso-75-mechanical-keyboard',
    sku: 'KAN-KEY-003',
    categorySlug: 'workspace',
    price: 7299,
    compareAtPrice: 9499,
    brand: 'Kanso Key',
    description:
      'Gasket-mounted CNC aluminum mechanical keyboard with hot-swappable tactile switches.',
    stockQuantity: 9,
    isFeatured: true,
  },
  {
    title: 'Nomad Everyday Tech Backpack 22L',
    slug: 'nomad-everyday-tech-backpack-22l',
    sku: 'NRD-BAG-004',
    categorySlug: 'workspace',
    price: 4299,
    compareAtPrice: 5999,
    brand: 'Nord Carry',
    description:
      'Weatherproof 1680D ballistic nylon commuter pack with suspended 16-inch laptop sleeve.',
    stockQuantity: 25,
    isFeatured: false,
  },
  {
    title: 'Stride Carbon Knit Runners',
    slug: 'stride-carbon-knit-runners',
    sku: 'STR-FTW-005',
    categorySlug: 'footwear',
    price: 5499,
    compareAtPrice: 7499,
    brand: 'Stride Lab',
    description:
      'Breathable 3D engineered knit upper paired with responsive dual-density midsole cushioning.',
    stockQuantity: 15,
    isFeatured: true,
  },
  {
    title: 'Lumina Architectural Desk Lamp',
    slug: 'lumina-architectural-desk-lamp',
    sku: 'STD-HML-006',
    categorySlug: 'home-living',
    price: 3499,
    compareAtPrice: 4499,
    brand: 'Studio Haus',
    description:
      'Glare-free CRI 95+ LED task lamp with stepless dimming and color temperature control.',
    stockQuantity: 14,
    isFeatured: false,
  },
  {
    title: 'Atelier Slim RFID Leather Wallet',
    slug: 'atelier-slim-rfid-leather-wallet',
    sku: 'ATL-ACC-007',
    categorySlug: 'accessories',
    price: 1799,
    compareAtPrice: 2499,
    brand: 'Atelier Craft',
    description:
      'Full-grain vegetable-tanned leather bifold with integrated RFID shielding.',
    stockQuantity: 40,
    isFeatured: false,
  },
];

async function seed() {
  console.log('Starting safe database seed...');

  // 1. Seed Categories (idempotent upsert by slug)
  const categoryMap = new Map();
  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        isActive: true,
      },
    });
    categoryMap.set(cat.slug, record.id);
  }
  console.log(`Seeded ${CATEGORIES.length} categories.`);

  // 2. Seed Products + Inventory (idempotent upsert by SKU)
  for (const prod of PRODUCTS) {
    const categoryId = categoryMap.get(prod.categorySlug);
    if (!categoryId) continue;

    await prisma.product.upsert({
      where: { sku: prod.sku },
      update: {},
      create: {
        categoryId,
        title: prod.title,
        slug: prod.slug,
        sku: prod.sku,
        description: prod.description,
        price: prod.price,
        compareAtPrice: prod.compareAtPrice,
        brand: prod.brand,
        isFeatured: prod.isFeatured,
        isActive: true,
        inventory: {
          create: {
            stockQuantity: prod.stockQuantity,
            lowStockThreshold: 5,
          },
        },
      },
    });
  }
  console.log(`Seeded ${PRODUCTS.length} sample products.`);

  // 3. Explicit development-only admin seed (never runs in production or overwrites existing users)
  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.SEED_ADMIN_EMAIL &&
    process.env.SEED_ADMIN_PASSWORD
  ) {
    const adminEmail = process.env.SEED_ADMIN_EMAIL.trim().toLowerCase();
    const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12);
      await prisma.user.create({
        data: {
          name: 'Store Admin',
          email: adminEmail,
          passwordHash,
          role: 'ADMIN',
          isActive: true,
          isEmailVerified: true,
        },
      });
      console.log(`Created development admin user: ${adminEmail}`);
    } else {
      console.log(`Admin user ${adminEmail} already exists; skipping.`);
    }
  } else {
    console.log(
      'Skipping admin user seed (set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in non-production to create one).'
    );
  }

  console.log('Database seed completed.');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
