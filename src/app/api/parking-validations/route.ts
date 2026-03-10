import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, isApiError } from "@/app/api/_utils/errors";
import { jsonError } from "@/app/api/_utils/response";
import { parsePagination } from "@/app/api/_utils/pagination";

export async function GET(request: NextRequest) {
  try {
    const { limit, skip } = parsePagination(request.nextUrl.searchParams);

    const validations = await prisma.parkingValidation.findMany({
      orderBy: {
        startTime: "desc",
      },
      take: limit,
      skip,
    });

    return NextResponse.json(validations);
  } catch (error) {
    console.error("Failed to fetch parking validations:", error);
    if (isApiError(error)) {
      return jsonError(error);
    }
    return jsonError(
      new ApiError("Failed to fetch parking validations", 500, "fetch_failed"),
    );
  }
}
