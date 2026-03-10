import { NextRequest, NextResponse } from "next/server";
import { ApiError, isApiError } from "@/app/api/_utils/errors";
import { jsonError } from "@/app/api/_utils/response";
import { listValidationWorkflowJobs } from "@/app/api/parking-validations/services/workflow.service";

function parseLimit(value: string | null) {
  if (!value) return 20;
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n) || n < 1) {
    throw new ApiError("Invalid limit", 400, "invalid_param", {
      param: "limit",
    });
  }
  return Math.min(n, 100);
}

export async function GET(request: NextRequest) {
  try {
    const limit = parseLimit(request.nextUrl.searchParams.get("limit"));
    const jobs = await listValidationWorkflowJobs({ limit });
    return NextResponse.json(jobs);
  } catch (error) {
    if (isApiError(error)) {
      return jsonError(error);
    }
    console.error("Failed to load validation workflows:", error);
    return jsonError(
      new ApiError("Failed to load workflows", 500, "load_failed"),
    );
  }
}
