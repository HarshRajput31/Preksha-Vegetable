import { PrismaClient, Role, VegetableCategory } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash('Password123!', 12);

  const [admin, staff, customer] = await Promise.all([
    prisma.user.upsert({
      where: { email: 'admin@freshveg.app' },
      update: {},
      create: {
        email: 'admin@freshveg.app',
        passwordHash,
        name: 'Riya Admin',
        role: Role.ADMIN,
      },
    }),
    prisma.user.upsert({
      where: { email: 'staff@freshveg.app' },
      update: {},
      create: {
        email: 'staff@freshveg.app',
        passwordHash,
        name: 'Sam Staff',
        role: Role.STAFF,
      },
    }),
    prisma.user.upsert({
      where: { email: 'sarah@freshveg.app' },
      update: {},
      create: {
        email: 'sarah@freshveg.app',
        passwordHash,
        name: 'Sarah J.',
        role: Role.CUSTOMER,
        phone: '+91 67060 4579',
        address: '253 Vienna St 5, 339465 880',
      },
    }),
  ]);

  const vegetables: {
    name: string;
    category: VegetableCategory;
    price: number;
    unit: string;
    stockQty: number;
  }[] = [
    { name: 'Tomatoes', category: VegetableCategory.FRUIT, price: 45, unit: 'kg', stockQty: 120 },
    { name: 'Onion', category: VegetableCategory.ROOT, price: 32, unit: 'kg', stockQty: 200 },
    { name: 'Potato', category: VegetableCategory.ROOT, price: 28, unit: 'kg', stockQty: 4 },
    { name: 'Spinach', category: VegetableCategory.LEAFY, price: 20, unit: 'bunch', stockQty: 60 },
    { name: 'Carrot', category: VegetableCategory.ROOT, price: 40, unit: 'kg', stockQty: 80 },
    { name: 'Broccoli', category: VegetableCategory.OTHER, price: 90, unit: 'kg', stockQty: 25 },
    { name: 'Coriander', category: VegetableCategory.HERB, price: 15, unit: 'bunch', stockQty: 3 },
    { name: 'Green Chilli', category: VegetableCategory.OTHER, price: 60, unit: 'kg', stockQty: 18 },
  ];

  for (const veg of vegetables) {
    const slug = veg.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await prisma.vegetable.upsert({
      where: { slug },
      update: {},
      create: { ...veg, slug },
    });
  }

  // eslint-disable-next-line no-console
  console.log('Seed complete:', {
    admin: admin.email,
    staff: staff.email,
    customer: customer.email,
    vegetables: vegetables.length,
    defaultPassword: 'Password123!',
  });
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
