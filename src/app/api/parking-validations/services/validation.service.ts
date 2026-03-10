import { prisma } from "@/lib/prisma";
import { ParkingSession, ParkingValidation } from "@prisma/client";

const GRACE_PERIOD_MS = 5 * 60 * 1000;

export async function hasMatchingValidation(
  session: ParkingSession,
): Promise<Boolean> {
  const sessionStartMinus = new Date(
    session.startTime.getTime() - GRACE_PERIOD_MS,
  );
  const sessionEndPlus = new Date(session.endTime.getTime() + GRACE_PERIOD_MS);

  const matchingValidation = await prisma.parkingValidation.findFirst({
    where: {
      lpn: session.lpn,
      locationName: session.locationName,
      startTime: { lte: sessionEndPlus },
      endTime: { gte: sessionStartMinus },
    },
    // tie-break for ambiguous matches.
    orderBy: [
      { startTime: "desc" },
      { endTime: "desc" },
      { createdAt: "desc" },
      { id: "asc" },
    ],
  });
  return Boolean(matchingValidation);
}

export async function hasNewerRelevantValidation(
  session: ParkingSession,
  checkedAt: Date,
): Promise<boolean> {
  const sessionStartMinus = new Date(
    session.startTime.getTime() - GRACE_PERIOD_MS,
  );
  const sessionEndPlus = new Date(session.endTime.getTime() + GRACE_PERIOD_MS);

  const newerValidation = await prisma.parkingValidation.findFirst({
    where: {
      lpn: session.lpn,
      locationName: session.locationName,
      startTime: { lte: sessionEndPlus },
      endTime: { gte: sessionStartMinus },
      createdAt: { gt: checkedAt },
    },
    orderBy: { createdAt: "desc" },
  });

  return Boolean(newerValidation);
}
