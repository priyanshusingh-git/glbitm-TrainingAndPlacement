import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Cleaning up previous placement drives and applications...');
  
  const deletedApps = await prisma.application.deleteMany({});
  console.log(`Deleted ${deletedApps.count} previous applications.`);

  const deletedDrives = await prisma.placementDrive.deleteMany({});
  console.log(`Deleted ${deletedDrives.count} previous placement drives.`);

  console.log('Database cleaned successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
