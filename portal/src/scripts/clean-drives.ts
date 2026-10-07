import dotenv from 'dotenv';
dotenv.config();

import prisma from '../lib/db';

async function main() {
  console.log('Cleaning up previous placement drives and applications...');

  try {
    const deletedApps = await prisma.application.deleteMany({});
    console.log(`Successfully removed ${deletedApps.count} existing placement application(s).`);

    const deletedDrives = await prisma.placementDrive.deleteMany({});
    console.log(`Successfully removed ${deletedDrives.count} existing placement drive(s).`);

    console.log('✅ Placement drives database is now fresh and clean.');
  } catch (error) {
    console.error('Error during cleanup:', error);
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
