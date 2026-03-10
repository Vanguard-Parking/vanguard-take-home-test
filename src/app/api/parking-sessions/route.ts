import { NextRequest, NextResponse } from "next/server";
import { fetchAllSessions } from "./services/session.service";
import { ApiError, isApiError } from "@/app/api/_utils/errors";
import { jsonError } from "@/app/api/_utils/response";
import { parsePagination } from "@/app/api/_utils/pagination";

export async function GET(request: NextRequest) {
  try {
    console.log(
      "Fetch parking sessions request URL:",
      request.nextUrl.searchParams,
    );
    const { limit, skip } = parsePagination(request.nextUrl.searchParams);

    const sessions = await fetchAllSessions(limit, skip);
    return NextResponse.json(sessions);
  } catch (error) {
    console.error("Failed to fetch parking sessions:", error);
    if (isApiError(error)) {
      return jsonError(error);
    }
    return jsonError(
      new ApiError("Failed to fetch parking sessions", 500, "fetch_failed"),
    );
  }
}
