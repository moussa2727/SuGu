// prisma/seed.ts
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, UserRole, OrderStatus, PaymentStatus, StockMovementType } from '@prisma/client';
import { Pool } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Starting database seed...');

  // ==================== CLEANUP ====================
  console.log('🧹 Cleaning existing data...');
  await prisma.reviewLike.deleteMany();
  await prisma.review.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.orderHistory.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.stockAlert.deleteMany();
  await prisma.productView.deleteMany();
  await prisma.priceHistory.deleteMany();
  await prisma.productStatusLog.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productTag.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.favoriteSession.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.commission.deleteMany();
  await prisma.stockAlertConfig.deleteMany();
  await prisma.managerProfile.deleteMany();
  await prisma.session.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.resetToken.deleteMany();
  await prisma.revokedToken.deleteMany();
  await prisma.loginHistory.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.user.deleteMany();

  console.log('✅ Cleanup complete');

  // ==================== USERS ====================
  console.log('👤 Creating users...');

  const admin = await prisma.user.create({
    data: {
      email: 'admin@sugu.com',
      password: '$2b$10$Ep7Q8qW3q2Q3q2Q3q2Q3qOEp7Q8qW3q2Q3q2Q3q2Q3q2Q3q2Q3q2Q3q', // password: admin123
      role: UserRole.ADMIN,
      firstName: 'Admin',
      lastName: 'System',
      phone: '+212600000000',
      isActive: true,
    },
  });

  const manager1 = await prisma.user.create({
    data: {
      email: 'manager1@techmaroc.ma',
      password: '$2b$10$Ep7Q8qW3q2Q3q2Q3q2Q3qOEp7Q8qW3q2Q3q2Q3q2Q3q2Q3q2Q3q2Q3q',
      role: UserRole.MANAGER,
      firstName: 'Ahmed',
      lastName: 'Benali',
      phone: '+212600000001',
      isActive: true,
    },
  });

  const manager2 = await prisma.user.create({
    data: {
      email: 'manager2@fashionstyle.ma',
      password: '$2b$10$Ep7Q8qW3q2Q3q2Q3q2Q3qOEp7Q8qW3q2Q3q2Q3q2Q3q2Q3q2Q3q2Q3q',
      role: UserRole.MANAGER,
      firstName: 'Fatima',
      lastName: 'Zahra',
      phone: '+212600000002',
      isActive: true,
    },
  });

  const manager3 = await prisma.user.create({
    data: {
      email: 'manager3@homeessentials.ma',
      password: '$2b$10$Ep7Q8qW3q2Q3q2Q3q2Q3qOEp7Q8qW3q2Q3q2Q3q2Q3q2Q3q2Q3q2Q3q',
      role: UserRole.MANAGER,
      firstName: 'Karim',
      lastName: 'El Fassi',
      phone: '+212600000003',
      isActive: true,
    },
  });

  const client1 = await prisma.user.create({
    data: {
      email: 'client1@gmail.com',
      password: '$2b$10$Ep7Q8qW3q2Q3q2Q3q2Q3qOEp7Q8qW3q2Q3q2Q3q2Q3q2Q3q2Q3q2Q3q',
      role: UserRole.CLIENT,
      firstName: 'Youssef',
      lastName: 'Amrani',
      phone: '+212600000010',
      isActive: true,
    },
  });

  const client2 = await prisma.user.create({
    data: {
      email: 'client2@gmail.com',
      password: '$2b$10$Ep7Q8qW3q2Q3q2Q3q2Q3qOEp7Q8qW3q2Q3q2Q3q2Q3q2Q3q2Q3q2Q3q',
      role: UserRole.CLIENT,
      firstName: 'Sara',
      lastName: 'Bensalem',
      phone: '+212600000011',
      isActive: true,
    },
  });

  console.log('✅ Users created');

  // ==================== MANAGER PROFILES (COMPANIES) ====================
  console.log('🏢 Creating manager profiles (companies)...');

  const company1 = await prisma.managerProfile.create({
    data: {
      userId: manager1.id,
      companyName: 'TechMaroc Solutions',
      companySlug: 'techmaroc-solutions',
      description: 'Leader marocain en électronique et gadgets technologiques',
      address: '123 Rue Mohammed V, Casablanca',
      city: 'Casablanca',
      country: 'MA',
      website: 'https://techmaroc.ma',
      siret: '12345678900012',
      isVerified: true,
      verifiedAt: new Date(),
      verifiedBy: admin.id,
      commissionRate: 2.5,
      isActive: true,
      companyIsActive: true,
    },
  });

  const company2 = await prisma.managerProfile.create({
    data: {
      userId: manager2.id,
      companyName: 'Fashion Style',
      companySlug: 'fashion-style',
      description: 'Mode et vêtements tendance pour hommes et femmes',
      address: '456 Boulevard Hassan II, Rabat',
      city: 'Rabat',
      country: 'MA',
      website: 'https://fashionstyle.ma',
      siret: '98765432100034',
      isVerified: true,
      verifiedAt: new Date(),
      verifiedBy: admin.id,
      commissionRate: 3.0,
      isActive: true,
      companyIsActive: true,
    },
  });

  const company3 = await prisma.managerProfile.create({
    data: {
      userId: manager3.id,
      companyName: 'Home Essentials',
      companySlug: 'home-essentials',
      description: 'Articles ménagers et décoration pour la maison',
      address: '789 Avenue Moulay Ismail, Marrakech',
      city: 'Marrakech',
      country: 'MA',
      website: 'https://homeessentials.ma',
      siret: '45612378900056',
      isVerified: true,
      verifiedAt: new Date(),
      verifiedBy: admin.id,
      commissionRate: 2.8,
      isActive: true,
      companyIsActive: true,
    },
  });

  console.log('✅ Companies created');

  // ==================== STOCK ALERT CONFIGS ====================
  console.log('🔔 Creating stock alert configs...');

  await prisma.stockAlertConfig.create({
    data: {
      managerProfileId: company1.id,
      defaultThreshold: 10,
      enableAlerts: true,
      alertFrequency: 'DAILY',
      notifyEmails: ['inventory@techmaroc.ma'],
    },
  });

  await prisma.stockAlertConfig.create({
    data: {
      managerProfileId: company2.id,
      defaultThreshold: 5,
      enableAlerts: true,
      alertFrequency: 'IMMEDIATE',
      notifyEmails: ['inventory@fashionstyle.ma'],
    },
  });

  await prisma.stockAlertConfig.create({
    data: {
      managerProfileId: company3.id,
      defaultThreshold: 8,
      enableAlerts: true,
      alertFrequency: 'HOURLY',
      notifyEmails: ['inventory@homeessentials.ma'],
    },
  });

  console.log('✅ Stock alert configs created');

  // ==================== CATEGORIES ====================
  console.log('📂 Creating categories...');

  const electronics = await prisma.category.create({
    data: {
      name: 'Électronique',
      slug: 'electronique',
      isActive: true,
      sortOrder: 1,
    },
  });

  const smartphones = await prisma.category.create({
    data: {
      name: 'Smartphones',
      slug: 'smartphones',
      isActive: true,
      sortOrder: 1,
      parent: { connect: { id: electronics.id } },
    },
  });

  const laptops = await prisma.category.create({
    data: {
      name: 'Ordinateurs Portables',
      slug: 'ordinateurs-portables',
      isActive: true,
      sortOrder: 2,
      parent: { connect: { id: electronics.id } },
    },
  });

  const accessories = await prisma.category.create({
    data: {
      name: 'Accessoires',
      slug: 'accessoires',
      isActive: true,
      sortOrder: 3,
      parent: { connect: { id: electronics.id } },
    },
  });

  const clothing = await prisma.category.create({
    data: {
      name: 'Vêtements',
      slug: 'vetements',
      isActive: true,
      sortOrder: 2,
    },
  });

  const menClothing = await prisma.category.create({
    data: {
      name: 'Hommes',
      slug: 'hommes',
      isActive: true,
      sortOrder: 1,
    },
  });

  const womenClothing = await prisma.category.create({
    data: {
      name: 'Femmes',
      slug: 'femmes',
      isActive: true,
      sortOrder: 2,
    },
  });

  const shoes = await prisma.category.create({
    data: {
      name: 'Chaussures',
      slug: 'chaussures',
      isActive: true,
      sortOrder: 3,
    },
  });

  const home = await prisma.category.create({
    data: {
      name: 'Maison',
      slug: 'maison',
      isActive: true,
      sortOrder: 3,
    },
  });

  const kitchen = await prisma.category.create({
    data: {
      name: 'Cuisine',
      slug: 'cuisine',
      isActive: true,
      sortOrder: 1,
      parent: { connect: { id: home.id } },
    },
  });

  const decor = await prisma.category.create({
    data: {
      name: 'Décoration',
      slug: 'decoration',
      isActive: true,
      sortOrder: 2,
      parent: { connect: { id: home.id } },
    },
  });

  const furniture = await prisma.category.create({
    data: {
      name: 'Mobilier',
      slug: 'mobilier',
      isActive: true,
      sortOrder: 3,
      parent: { connect: { id: home.id } },
    },
  });

  const gadgets = await prisma.category.create({
    data: {
      name: 'Gadgets',
      slug: 'gadgets',
      isActive: true,
      sortOrder: 4,
    },
  });

  console.log('✅ Categories created');

  // ==================== TAGS ====================
  console.log('🏷️  Creating tags...');

  const tagNew = await prisma.tag.create({
    data: { name: 'Nouveau', slug: 'nouveau' },
  });

  const tagSale = await prisma.tag.create({
    data: { name: 'Promo', slug: 'promo' },
  });

  const tagBestseller = await prisma.tag.create({
    data: { name: 'Bestseller', slug: 'bestseller' },
  });

  const tagPremium = await prisma.tag.create({
    data: { name: 'Premium', slug: 'premium' },
  });

  const tagEco = await prisma.tag.create({
    data: { name: 'Écologique', slug: 'ecologique' },
  });

  console.log('✅ Tags created');

  // ==================== PRODUCTS ====================
  console.log('📦 Creating products...');

  const product1 = await prisma.product.create({
    data: {
      name: 'iPhone 15 Pro Max',
      slug: 'iphone-15-pro-max',
      reference: 'IP15PM-256-BLK',
      description: 'Le smartphone le plus puissant d\'Apple avec puce A17 Pro',
      price: 14999,
      photoUrl: 'https://example.com/iphone15.jpg',
      photoPublicId: 'iphone15',
      stockQuantity: 50,
      lowStockThreshold: 10,
      isOutOfStock: false,
      totalSold: 120,
      averageRating: 4.8,
      reviewCount: 45,
      isActive: true,
      isDeleted: false,
      createdBy: manager1.id,
      managerProfileId: company1.id,
      categoryId: smartphones.id,
      categoryPath: 'electronique/smartphones',
      images: {
        create: [
          {
            url: 'https://example.com/iphone15-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
          {
            url: 'https://example.com/iphone15-2.jpg',
            isPrimary: false,
            sortOrder: 2,
          },
        ],
      },
    },
  });

  const product2 = await prisma.product.create({
    data: {
      name: 'Samsung Galaxy S24 Ultra',
      slug: 'samsung-galaxy-s24-ultra',
      reference: 'S24U-512-TIT',
      description: 'Le flagship Android avec S Pen intégré et IA avancée',
      price: 13999,
      discount: 10,
      discountPrice: 12599,
      discountStart: new Date('2024-01-01'),
      discountEnd: new Date('2024-12-31'),
      photoUrl: 'https://example.com/s24ultra.jpg',
      photoPublicId: 's24ultra',
      stockQuantity: 35,
      lowStockThreshold: 10,
      isOutOfStock: false,
      totalSold: 85,
      averageRating: 4.6,
      reviewCount: 38,
      isActive: true,
      isDeleted: false,
      createdBy: manager1.id,
      managerProfileId: company1.id,
      categoryId: smartphones.id,
      categoryPath: 'electronique/smartphones',
      images: {
        create: [
          {
            url: 'https://example.com/s24ultra-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [
          { tag: { connect: { id: tagSale.id } } },
          { tag: { connect: { id: tagBestseller.id } } },
        ],
      },
    },
  });

  const product3 = await prisma.product.create({
    data: {
      name: 'MacBook Pro 16" M3',
      slug: 'macbook-pro-16-m3',
      reference: 'MBP16-M3-512',
      description: 'Ordinateur portable professionnel avec puce M3',
      price: 24999,
      photoUrl: 'https://example.com/macbook.jpg',
      photoPublicId: 'macbook',
      stockQuantity: 20,
      lowStockThreshold: 5,
      isOutOfStock: false,
      totalSold: 45,
      averageRating: 4.9,
      reviewCount: 28,
      isActive: true,
      isDeleted: false,
      createdBy: manager1.id,
      managerProfileId: company1.id,
      categoryId: laptops.id,
      categoryPath: 'electronique/ordinateurs-portables',
      images: {
        create: [
          {
            url: 'https://example.com/macbook-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [{ tag: { connect: { id: tagPremium.id } } }],
      },
    },
  });

  const product4 = await prisma.product.create({
    data: {
      name: 'AirPods Pro 2',
      slug: 'airpods-pro-2',
      reference: 'APP2-USB-C',
      description: 'Écouteurs sans fil avec réduction de bruit active',
      price: 2999,
      discount: 15,
      discountPrice: 2549,
      discountStart: new Date('2024-06-01'),
      discountEnd: new Date('2024-12-31'),
      photoUrl: 'https://example.com/airpods.jpg',
      photoPublicId: 'airpods',
      stockQuantity: 100,
      lowStockThreshold: 20,
      isOutOfStock: false,
      totalSold: 200,
      averageRating: 4.7,
      reviewCount: 95,
      isActive: true,
      isDeleted: false,
      createdBy: manager1.id,
      managerProfileId: company1.id,
      categoryId: accessories.id,
      categoryPath: 'electronique/accessoires',
      images: {
        create: [
          {
            url: 'https://example.com/airpods-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [
          { tag: { connect: { id: tagSale.id } } },
          { tag: { connect: { id: tagBestseller.id } } },
        ],
      },
    },
  });

  const product5 = await prisma.product.create({
    data: {
      name: 'T-Shirt Premium Coton Bio',
      slug: 't-shirt-premium-coton-bio',
      reference: 'TS-H-BLK-M',
      description: 'T-shirt en coton biologique 100%, coupe ajustée',
      price: 199,
      photoUrl: 'https://example.com/tshirt.jpg',
      photoPublicId: 'tshirt',
      stockQuantity: 200,
      lowStockThreshold: 30,
      isOutOfStock: false,
      totalSold: 350,
      averageRating: 4.5,
      reviewCount: 120,
      isActive: true,
      isDeleted: false,
      createdBy: manager2.id,
      managerProfileId: company2.id,
      categoryId: menClothing.id,
      categoryPath: 'vetements/hommes',
      images: {
        create: [
          {
            url: 'https://example.com/tshirt-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [
          { tag: { connect: { id: tagEco.id } } },
          { tag: { connect: { id: tagNew.id } } },
        ],
      },
    },
  });

  const product6 = await prisma.product.create({
    data: {
      name: 'Jean Slim Fit Denim',
      slug: 'jean-slim-fit-denim',
      reference: 'JN-SLF-BLU-32',
      description: 'Jean slim fit en denim de haute qualité',
      price: 399,
      photoUrl: 'https://example.com/jean.jpg',
      photoPublicId: 'jean',
      stockQuantity: 150,
      lowStockThreshold: 25,
      isOutOfStock: false,
      totalSold: 280,
      averageRating: 4.4,
      reviewCount: 95,
      isActive: true,
      isDeleted: false,
      createdBy: manager2.id,
      managerProfileId: company2.id,
      categoryId: menClothing.id,
      categoryPath: 'vetements/hommes',
      images: {
        create: [
          {
            url: 'https://example.com/jean-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [{ tag: { connect: { id: tagBestseller.id } } }],
      },
    },
  });

  const product7 = await prisma.product.create({
    data: {
      name: 'Robe Été Florale',
      slug: 'robe-ete-florale',
      reference: 'RB-FLR-S-38',
      description: 'Robe d\'été légère avec motif floral',
      price: 599,
      discount: 20,
      discountPrice: 479,
      discountStart: new Date('2024-06-01'),
      discountEnd: new Date('2024-08-31'),
      photoUrl: 'https://example.com/robe.jpg',
      photoPublicId: 'robe',
      stockQuantity: 80,
      lowStockThreshold: 15,
      isOutOfStock: false,
      totalSold: 150,
      averageRating: 4.6,
      reviewCount: 65,
      isActive: true,
      isDeleted: false,
      createdBy: manager2.id,
      managerProfileId: company2.id,
      categoryId: womenClothing.id,
      categoryPath: 'vetements/femmes',
      images: {
        create: [
          {
            url: 'https://example.com/robe-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [
          { tag: { connect: { id: tagSale.id } } },
          { tag: { connect: { id: tagNew.id } } },
        ],
      },
    },
  });

  const product8 = await prisma.product.create({
    data: {
      name: 'Sneakers Urban Comfort',
      slug: 'sneakers-urban-comfort',
      reference: 'SNK-URB-WHT-42',
      description: 'Sneakers confortables pour usage quotidien',
      price: 699,
      photoUrl: 'https://example.com/sneakers.jpg',
      photoPublicId: 'sneakers',
      stockQuantity: 120,
      lowStockThreshold: 20,
      isOutOfStock: false,
      totalSold: 180,
      averageRating: 4.3,
      reviewCount: 78,
      isActive: true,
      isDeleted: false,
      createdBy: manager2.id,
      managerProfileId: company2.id,
      categoryId: shoes.id,
      categoryPath: 'vetements/chaussures',
      images: {
        create: [
          {
            url: 'https://example.com/sneakers-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [{ tag: { connect: { id: tagNew.id } } }],
      },
    },
  });

  const product9 = await prisma.product.create({
    data: {
      name: 'Robot Multifonction 5L',
      slug: 'robot-multifonction-5l',
      reference: 'RBT-MUL-5L-BLK',
      description: 'Robot de cuisine multifonction avec 12 programmes',
      price: 2499,
      photoUrl: 'https://example.com/robot.jpg',
      photoPublicId: 'robot',
      stockQuantity: 40,
      lowStockThreshold: 10,
      isOutOfStock: false,
      totalSold: 90,
      averageRating: 4.7,
      reviewCount: 42,
      isActive: true,
      isDeleted: false,
      createdBy: manager3.id,
      managerProfileId: company3.id,
      categoryId: kitchen.id,
      categoryPath: 'maison/cuisine',
      images: {
        create: [
          {
            url: 'https://example.com/robot-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [
          { tag: { connect: { id: tagPremium.id } } },
          { tag: { connect: { id: tagBestseller.id } } },
        ],
      },
    },
  });

  const product10 = await prisma.product.create({
    data: {
      name: 'Cafetière à Pression Italienne',
      slug: 'cafetiere-pression-italienne',
      reference: 'CAF-PRS-6CP-ALU',
      description: 'Cafetière traditionnelle italienne 6 tasses',
      price: 399,
      discount: 25,
      discountPrice: 299,
      discountStart: new Date('2024-01-01'),
      discountEnd: new Date('2024-12-31'),
      photoUrl: 'https://example.com/cafetiere.jpg',
      photoPublicId: 'cafetiere',
      stockQuantity: 60,
      lowStockThreshold: 15,
      isOutOfStock: false,
      totalSold: 130,
      averageRating: 4.5,
      reviewCount: 58,
      isActive: true,
      isDeleted: false,
      createdBy: manager3.id,
      managerProfileId: company3.id,
      categoryId: kitchen.id,
      categoryPath: 'maison/cuisine',
      images: {
        create: [
          {
            url: 'https://example.com/cafetiere-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [
          { tag: { connect: { id: tagSale.id } } },
          { tag: { connect: { id: tagEco.id } } },
        ],
      },
    },
  });

  const product11 = await prisma.product.create({
    data: {
      name: 'Lampe LED Design Minimaliste',
      slug: 'lampe-led-design-minimaliste',
      reference: 'LMP-LED-WHT-DIM',
      description: 'Lampe de bureau LED avec variateur d\'intensité',
      price: 599,
      photoUrl: 'https://example.com/lampe.jpg',
      photoPublicId: 'lampe',
      stockQuantity: 75,
      lowStockThreshold: 15,
      isOutOfStock: false,
      totalSold: 110,
      averageRating: 4.4,
      reviewCount: 52,
      isActive: true,
      isDeleted: false,
      createdBy: manager3.id,
      managerProfileId: company3.id,
      categoryId: decor.id,
      categoryPath: 'maison/decoration',
      images: {
        create: [
          {
            url: 'https://example.com/lampe-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [{ tag: { connect: { id: tagNew.id } } }],
      },
    },
  });

  const product12 = await prisma.product.create({
    data: {
      name: 'Chaise de Bureau Ergonomique',
      slug: 'chaise-bureau-ergonomique',
      reference: 'CHR-ERG-BLK-NOU',
      description: 'Chaise ergonomique avec support lombaire ajustable',
      price: 1999,
      photoUrl: 'https://example.com/chaise.jpg',
      photoPublicId: 'chaise',
      stockQuantity: 30,
      lowStockThreshold: 8,
      isOutOfStock: false,
      totalSold: 65,
      averageRating: 4.6,
      reviewCount: 38,
      isActive: true,
      isDeleted: false,
      createdBy: manager3.id,
      managerProfileId: company3.id,
      categoryId: furniture.id,
      categoryPath: 'maison/mobilier',
      images: {
        create: [
          {
            url: 'https://example.com/chaise-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [{ tag: { connect: { id: tagPremium.id } } }],
      },
    },
  });

  const product13 = await prisma.product.create({
    data: {
      name: 'Montre Connectée Sport',
      slug: 'montre-connectee-sport',
      reference: 'MNT-SPT-BLK-42',
      description: 'Montre intelligente avec GPS et suivi fitness',
      price: 1299,
      discount: 10,
      discountPrice: 1169,
      discountStart: new Date('2024-03-01'),
      discountEnd: new Date('2024-12-31'),
      photoUrl: 'https://example.com/montre.jpg',
      photoPublicId: 'montre',
      stockQuantity: 85,
      lowStockThreshold: 15,
      isOutOfStock: false,
      totalSold: 145,
      averageRating: 4.5,
      reviewCount: 68,
      isActive: true,
      isDeleted: false,
      createdBy: manager1.id,
      managerProfileId: company1.id,
      categoryId: gadgets.id,
      categoryPath: 'gadgets',
      images: {
        create: [
          {
            url: 'https://example.com/montre-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [
          { tag: { connect: { id: tagSale.id } } },
          { tag: { connect: { id: tagNew.id } } },
        ],
      },
    },
  });

  const product14 = await prisma.product.create({
    data: {
      name: 'Enceinte Bluetooth Portable',
      slug: 'enceinte-bluetooth-portable',
      reference: 'ENC-BLU-WAT-IPX7',
      description: 'Enceinte waterproof avec 20h d\'autonomie',
      price: 699,
      photoUrl: 'https://example.com/enceinte.jpg',
      photoPublicId: 'enceinte',
      stockQuantity: 95,
      lowStockThreshold: 18,
      isOutOfStock: false,
      totalSold: 175,
      averageRating: 4.4,
      reviewCount: 82,
      isActive: true,
      isDeleted: false,
      createdBy: manager2.id,
      managerProfileId: company2.id,
      categoryId: gadgets.id,
      categoryPath: 'gadgets',
      images: {
        create: [
          {
            url: 'https://example.com/enceinte-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [
          { tag: { connect: { id: tagBestseller.id } } },
          { tag: { connect: { id: tagEco.id } } },
        ],
      },
    },
  });

  const product15 = await prisma.product.create({
    data: {
      name: 'Chargeur Sans Fil Rapide',
      slug: 'chargeur-sans-fil-rapide',
      reference: 'CHG-WLS-15W-BLK',
      description: 'Chargeur sans fil 15W compatible Qi',
      price: 349,
      discount: 30,
      discountPrice: 244,
      discountStart: new Date('2024-04-01'),
      discountEnd: new Date('2024-12-31'),
      photoUrl: 'https://example.com/chargeur.jpg',
      photoPublicId: 'chargeur',
      stockQuantity: 150,
      lowStockThreshold: 25,
      isOutOfStock: false,
      totalSold: 220,
      averageRating: 4.3,
      reviewCount: 95,
      isActive: true,
      isDeleted: false,
      createdBy: manager3.id,
      managerProfileId: company3.id,
      categoryId: gadgets.id,
      categoryPath: 'gadgets',
      images: {
        create: [
          {
            url: 'https://example.com/chargeur-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
      tags: {
        create: [
          { tag: { connect: { id: tagSale.id } } },
          { tag: { connect: { id: tagBestseller.id } } },
        ],
      },
    },
  });

  const product16 = await prisma.product.create({
    data: {
      name: 'Cable USB-C Premium 2m',
      slug: 'cable-usb-c-premium-2m',
      reference: 'CBL-USB-2M-WHT',
      description: 'Cable USB-C haute qualité 2 mètres',
      price: 99,
      photoUrl: 'https://example.com/cable.jpg',
      photoPublicId: 'cable',
      stockQuantity: 3,
      lowStockThreshold: 10,
      isOutOfStock: false,
      totalSold: 500,
      averageRating: 4.2,
      reviewCount: 150,
      isActive: true,
      isDeleted: false,
      createdBy: manager1.id,
      managerProfileId: company1.id,
      categoryId: accessories.id,
      categoryPath: 'electronique/accessoires',
      images: {
        create: [
          {
            url: 'https://example.com/cable-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
    },
  });

  const product17 = await prisma.product.create({
    data: {
      name: 'Coque iPhone 15 Pro Max',
      slug: 'coque-iphone-15-pro-max',
      reference: 'COQ-IP15-PM-TPU',
      description: 'Coque de protection en TPU transparente',
      price: 149,
      photoUrl: 'https://example.com/coque.jpg',
      photoPublicId: 'coque',
      stockQuantity: 0,
      lowStockThreshold: 5,
      isOutOfStock: true,
      totalSold: 300,
      averageRating: 4.1,
      reviewCount: 88,
      isActive: true,
      isDeleted: false,
      createdBy: manager1.id,
      managerProfileId: company1.id,
      categoryId: accessories.id,
      categoryPath: 'electronique/accessoires',
      images: {
        create: [
          {
            url: 'https://example.com/coque-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
    },
  });

  const product18 = await prisma.product.create({
    data: {
      name: 'Ancien Modèle Smartphone',
      slug: 'ancien-modele-smartphone',
      reference: 'OLD-SMP-64-GRY',
      description: 'Modèle ancien en stock limité',
      price: 2999,
      photoUrl: 'https://example.com/oldphone.jpg',
      photoPublicId: 'oldphone',
      stockQuantity: 5,
      lowStockThreshold: 5,
      isOutOfStock: false,
      totalSold: 50,
      averageRating: 3.8,
      reviewCount: 22,
      isActive: false,
      isDeleted: false,
      deactivatedAt: new Date(),
      deactivatedBy: manager1.id,
      createdBy: manager1.id,
      managerProfileId: company1.id,
      categoryId: smartphones.id,
      categoryPath: 'electronique/smartphones',
      images: {
        create: [
          {
            url: 'https://example.com/oldphone-1.jpg',
            isPrimary: true,
            sortOrder: 1,
          },
        ],
      },
    },
  });

  console.log('✅ Products created');

  // ==================== STOCK MOVEMENTS ====================
  console.log('📊 Creating stock movements...');

  await prisma.stockMovement.create({
    data: {
      productId: product1.id,
      quantity: 50,
      oldStock: 0,
      newStock: 50,
      type: StockMovementType.IMPORT,
      reason: 'Import initial',
      createdBy: manager1.id,
    },
  });

  await prisma.stockMovement.create({
    data: {
      productId: product16.id,
      quantity: 10,
      oldStock: 13,
      newStock: 3,
      type: StockMovementType.ORDER,
      reason: 'Vente client',
      createdBy: 'SYSTEM',
    },
  });

  await prisma.stockMovement.create({
    data: {
      productId: product17.id,
      quantity: 5,
      oldStock: 5,
      newStock: 0,
      type: StockMovementType.ORDER,
      reason: 'Vente client - rupture stock',
      createdBy: 'SYSTEM',
    },
  });

  console.log('✅ Stock movements created');

  // ==================== STOCK ALERTS ====================
  console.log('🚨 Creating stock alerts...');

  await prisma.stockAlert.create({
    data: {
      productId: product16.id,
      threshold: 10,
      currentStock: 3,
      message: 'Stock critique pour Cable USB-C Premium 2m',
      isResolved: false,
    },
  });

  await prisma.stockAlert.create({
    data: {
      productId: product17.id,
      threshold: 5,
      currentStock: 0,
      message: 'Rupture de stock pour Coque iPhone 15 Pro Max',
      isResolved: false,
    },
  });

  console.log('✅ Stock alerts created');

  // ==================== REVIEWS ====================
  console.log('⭐ Creating reviews...');

  const review1 = await prisma.review.create({
    data: {
      userId: client1.id,
      productId: product1.id,
      rating: 5,
      title: 'Excellent smartphone',
      comment: 'Le meilleur iPhone que j\'ai eu. Performances incroyables et batterie longue durée.',
      isVerified: true,
      isVisible: true,
      likeCount: 12,
    },
  });

  const review2 = await prisma.review.create({
    data: {
      userId: client2.id,
      productId: product2.id,
      rating: 4,
      title: 'Très bon Android',
      comment: 'Super téléphone, S Pen très pratique. Juste un peu cher.',
      isVerified: true,
      isVisible: true,
      likeCount: 8,
    },
  });

  const review3 = await prisma.review.create({
    data: {
      userId: client1.id,
      productId: product5.id,
      rating: 5,
      title: 'T-shirt de qualité',
      comment: 'Coton très doux, coupe parfaite. Je recommande!',
      isVerified: true,
      isVisible: true,
      likeCount: 5,
    },
  });

  const review4 = await prisma.review.create({
    data: {
      userId: client2.id,
      productId: product9.id,
      rating: 4,
      title: 'Robot très pratique',
      comment: 'Fait tout ce qu\'il faut. Un peu bruyant mais efficace.',
      isVerified: true,
      isVisible: true,
      likeCount: 3,
    },
  });

  await prisma.reviewLike.create({
    data: {
      reviewId: review1.id,
      userId: client2.id,
    },
  });

  console.log('✅ Reviews created');

  // ==================== ORDERS ====================
  console.log('📦 Creating orders...');

  const order1 = await prisma.order.create({
    data: {
      orderNumber: 'ORD-' + Date.now().toString(36).toUpperCase() + '-A1',
      clientId: client1.id,
      clientName: 'Youssef Amrani',
      clientPhone: '+212600000010',
      clientEmail: 'client1@gmail.com',
      subtotal: 14999,
      shippingCost: 50,
      taxAmount: 0,
      discount: 0,
      totalAmount: 15049,
      orderStatus: OrderStatus.DELIVERED,
      paymentStatus: PaymentStatus.PAID,
      items: {
        create: [
          {
            productId: product1.id,
            productName: product1.name,
            unitPrice: product1.price,
            quantity: 1,
            subtotal: product1.price,
            managerProfileId: company1.id,
            companyName: company1.companyName,
            companySlug: company1.companySlug,
          },
        ],
      },
      history: {
        create: [
          {
            status: OrderStatus.PENDING,
            description: 'Commande créée',
            changedBy: client1.id,
          },
          {
            status: OrderStatus.CONFIRMED,
            description: 'Commande confirmée',
            changedBy: manager1.id,
          },
          {
            status: OrderStatus.SHIPPED,
            description: 'Commande expédiée',
            changedBy: manager1.id,
          },
          {
            status: OrderStatus.DELIVERED,
            description: 'Commande livrée',
            changedBy: 'SYSTEM',
          },
        ],
      },
    },
  });

  const order2 = await prisma.order.create({
    data: {
      orderNumber: 'ORD-' + (Date.now() + 1).toString(36).toUpperCase() + '-A2',
      clientId: client2.id,
      clientName: 'Sara Bensalem',
      clientPhone: '+212600000011',
      clientEmail: 'client2@gmail.com',
      subtotal: 598,
      shippingCost: 30,
      taxAmount: 0,
      discount: 0,
      totalAmount: 628,
      orderStatus: OrderStatus.CONFIRMED,
      paymentStatus: PaymentStatus.PAID,
      items: {
        create: [
          {
            productId: product5.id,
            productName: product5.name,
            unitPrice: product5.price,
            quantity: 3,
            subtotal: product5.price * 3,
            managerProfileId: company2.id,
            companyName: company2.companyName,
            companySlug: company2.companySlug,
          },
        ],
      },
      history: {
        create: [
          {
            status: OrderStatus.PENDING,
            description: 'Commande créée',
            changedBy: client2.id,
          },
          {
            status: OrderStatus.CONFIRMED,
            description: 'Commande confirmée',
            changedBy: manager2.id,
          },
        ],
      },
    },
  });

  console.log('✅ Orders created');

  // ==================== FAVORITES ====================
  console.log('❤️  Creating favorites...');

  await prisma.favorite.create({
    data: {
      userId: client1.id,
      productId: product1.id,
    },
  });

  await prisma.favorite.create({
    data: {
      userId: client1.id,
      productId: product3.id,
    },
  });

  await prisma.favorite.create({
    data: {
      userId: client2.id,
      productId: product5.id,
    },
  });

  await prisma.favorite.create({
    data: {
      userId: client2.id,
      productId: product7.id,
    },
  });

  console.log('✅ Favorites created');

  // ==================== NOTIFICATIONS ====================
  console.log('🔔 Creating notifications...');

  await prisma.notification.create({
    data: {
      userId: client1.id,
      title: 'Commande livrée',
      message: 'Votre commande ORD-XXX a été livrée avec succès.',
      type: 'DELIVERY',
      channel: 'EMAIL',
      status: 'SENT',
      resourceType: 'Order',
      resourceId: order1.id,
      isRead: false,
      sentAt: new Date(),
    },
  });

  await prisma.notification.create({
    data: {
      userId: manager1.id,
      managerProfileId: company1.id,
      title: 'Alerte stock',
      message: 'Le produit Cable USB-C Premium 2m est en stock critique.',
      type: 'STOCK_ALERT',
      channel: 'EMAIL',
      status: 'PENDING',
      resourceType: 'Product',
      resourceId: product16.id,
      isRead: false,
    },
  });

  console.log('✅ Notifications created');

  // ==================== COMMISSIONS ====================
  console.log('💰 Creating commissions...');

  await prisma.commission.create({
    data: {
      managerProfileId: company1.id,
      periodStart: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
      periodEnd: new Date(),
      totalSales: 15000,
      commissionRate: 2.5,
      orderCount: 12,
      commissionAmount: 375,
      status: 'PENDING',
    },
  });

  await prisma.commission.create({
    data: {
      managerProfileId: company2.id,
      periodStart: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
      periodEnd: new Date(),
      totalSales: 8500,
      commissionRate: 3.0,
      orderCount: 8,
      commissionAmount: 255,
      status: 'PENDING',
    },
  });

  await prisma.commission.create({
    data: {
      managerProfileId: company3.id,
      periodStart: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
      periodEnd: new Date(),
      totalSales: 6200,
      commissionRate: 2.8,
      orderCount: 5,
      commissionAmount: 173.6,
      status: 'PENDING',
    },
  });

  console.log('✅ Commissions created');

  // ==================== CART ====================
  console.log('🛒 Creating carts...');

  await prisma.cart.create({
    data: {
      userId: client1.id,
      status: 'ACTIVE',
      totalAmount: 0,
      itemCount: 0,
      lastActivity: new Date(),
      items: {
        create: [
          {
            productId: product2.id,
            quantity: 1,
            unitPrice: product2.discountPrice ?? product2.price,
            totalPrice: product2.discountPrice ?? product2.price,
          },
        ],
      },
    },
  });

  console.log('✅ Carts created');

  console.log('🎉 Database seeded successfully!');
  console.log('\n📊 Summary:');
  console.log(`- Users: 5 (1 admin, 3 managers, 2 clients)`);
  console.log(`- Companies: 3 (TechMaroc, Fashion Style, Home Essentials)`);
  console.log(`- Categories: 13 (3 main categories with subcategories + 1 shared)`);
  console.log(`- Products: 18 (covering all scenarios)`);
  console.log(`- Tags: 5`);
  console.log(`- Reviews: 4`);
  console.log(`- Orders: 2`);
  console.log(`- Stock movements: 3`);
  console.log(`- Stock alerts: 2`);
  console.log(`- Favorites: 4`);
  console.log(`- Notifications: 2`);
  console.log(`- Commissions: 3`);
  console.log(`- Carts: 1`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });