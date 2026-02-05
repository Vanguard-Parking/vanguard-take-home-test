import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "100", 10);

    const sessions = await prisma.parkingSession.findMany({
      orderBy: {
        startTime: "desc",
      },
      take: limit,
    });

    return NextResponse.json(sessions);
  } catch (error) {
    console.error("Failed to fetch parking sessions:", error);
    return NextResponse.json(
      { error: "Failed to fetch parking sessions" },
      { status: 500 }
    );
  }
}
