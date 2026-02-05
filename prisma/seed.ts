import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const LOCATION_NAME = 'Downtown Garage - Lot A';

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFrom<T>(values: T[]): T {
  return values[Math.floor(Math.random() * values.length)];
}

function randomLpn(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const letterPart = Array.from({ length: 3 }, () => letters[randomBetween(0, letters.length - 1)]).join('');
  const numberPart = Array.from({ length: 4 }, () => numbers[randomBetween(0, numbers.length - 1)]).join('');
  return `${letterPart}-${numberPart}`;
}

function addMinutes(base: Date, minutes: number): Date {
  return new Date(base.getTime() + minutes * 60 * 1000);
}

async function main() {
  console.log('🌱 Seeding database...');

  await prisma.parkingSession.deleteMany();
  await prisma.parkingValidation.deleteMany();

  const sessions: {
    lpn: string;
    startTime: Date;
    endTime: Date;
    locationName: string;
  }[] = [];

  const totalSessions = 40;
  const daysBack = 10;

  for (let i = 0; i < totalSessions; i++) {
    const dayOffset = randomBetween(0, daysBack);
    const start = new Date();
    start.setDate(start.getDate() - dayOffset);
    start.setHours(randomBetween(6, 20), randomBetween(0, 59), 0, 0);

    const durationMinutes = randomBetween(45, 240);
    const end = addMinutes(start, durationMinutes);

    sessions.push({
      lpn: randomLpn(),
      startTime: start,
      endTime: end,
      locationName: LOCATION_NAME,
    });
  }

  const validations: {
    lpn: string;
    startTime: Date;
    endTime: Date;
    locationName: string;
  }[] = [];

  const matchingSessions = sessions.slice(0, Math.floor(totalSessions * 0.6));
  for (const session of matchingSessions) {
    const validationStart = addMinutes(session.startTime, randomBetween(5, 30));
    const validationEnd = addMinutes(validationStart, randomBetween(30, 120));

    validations.push({
      lpn: session.lpn,
      startTime: validationStart,
      endTime: validationEnd,
      locationName: LOCATION_NAME,
    });
  }

  for (let i = 0; i < 10; i++) {
    const session = randomFrom(sessions);
    const invalidStart = addMinutes(session.endTime, randomBetween(30, 240));
    const invalidEnd = addMinutes(invalidStart, randomBetween(30, 120));

    validations.push({
      lpn: session.lpn,
      startTime: invalidStart,
      endTime: invalidEnd,
      locationName: LOCATION_NAME,
    });
  }

  for (let i = 0; i < 8; i++) {
    const start = new Date();
    start.setDate(start.getDate() - randomBetween(0, daysBack));
    start.setHours(randomBetween(6, 20), randomBetween(0, 59), 0, 0);
    const end = addMinutes(start, randomBetween(30, 180));

    validations.push({
      lpn: randomLpn(),
      startTime: start,
      endTime: end,
      locationName: LOCATION_NAME,
    });
  }

  await prisma.parkingSession.createMany({ data: sessions });
  await prisma.parkingValidation.createMany({ data: validations });

  console.log(`✅ Created ${sessions.length} parking sessions`);
  console.log(`✅ Created ${validations.length} parking validations`);
  console.log('🎉 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
