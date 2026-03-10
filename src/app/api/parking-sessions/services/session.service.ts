import { prisma } from "@/lib/prisma";
import { ParkingSession } from "@prisma/client";

export async function updateSessionValidation(
  sessionId: string,
  isValid: boolean,
): Promise<ParkingSession> {
  return prisma.parkingSession.update({
    where: { id: sessionId },
    data: {
      isValid,
      checkedAt: new Date(),
    },
  });
}

export async function fetchAllSessions(
  limit: number,
  skip: number,
): Promise<ParkingSession[]> {
  return prisma.parkingSession.findMany({
    orderBy: {
      startTime: "desc",
    },
    take: limit,
    skip,
  });
}

export async function fetchSessionById(
  sessionId: string,
): Promise<ParkingSession | null> {
  return prisma.parkingSession.findUnique({
    where: { id: sessionId },
  });
}
