import { NextRequest, NextResponse } from "next/server";
import { hasNewerRelevantValidation } from "@/app/api/parking-validations/services/validation.service";
import { scheduleValidationWorkflowJob } from "@/app/api/parking-validations/services/workflow.service";
import { fetchSessionById } from "@/app/api/parking-sessions/services/session.service";
import { ParkingSession } from "@prisma/client";
import { ApiError, isApiError } from "@/app/api/_utils/errors";
import { jsonError } from "@/app/api/_utils/response";

export type CheckRequestParams = {
  id: string;
};

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<CheckRequestParams> },
) {
  try {
    const { id } = await params;
    if (!id) {
      throw new ApiError("Missing session id", 400, "invalid_param", {
        param: "id",
      });
    }
    console.log("Checking parking session with ID:", id);
    const session: ParkingSession | null = await fetchSessionById(id);

    if (!session) {
      return jsonError("Parking session not found", 404, "not_found");
    }

    const hasToBeComputed = session.checkedAt
      ? await hasNewerRelevantValidation(session, session.checkedAt)
      : true;

    if (!hasToBeComputed) {
      console.log(
        "No newer relevant validation found, skipping validation check for session ID:",
        id,
      );
      return NextResponse.json(
        {
          session,
        },
        { status: 200 },
      );
    }

    const job = await scheduleValidationWorkflowJob(session.id);

    console.log("Scheduled validation workflow job", job.id, "for session", id);

    return NextResponse.json(
      {
        job,
      },
      { status: 202 },
    );
  } catch (error) {
    console.error("Failed to check parking session:", error);
    if (isApiError(error)) {
      return jsonError(error);
    }
    return jsonError(
      new ApiError("Failed to check parking session", 500, "check_failed"),
    );
  }
}
