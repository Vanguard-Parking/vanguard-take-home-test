import { NextResponse } from "next/server";
import {
  hasMatchingValidation,
  hasNewerRelevantValidation,
} from "@/app/api/parking-validations/services/validation.service";
import {
  fetchSessionById,
  updateSessionValidation,
} from "@/app/api/parking-sessions/services/session.service";
import { ParkingSession } from "@prisma/client";
import { ApiError, isApiError } from "@/app/api/_utils/errors";
import { jsonError } from "@/app/api/_utils/response";

type CheckRequestParams = {
  id: string;
};

export async function POST({ params }: { params: CheckRequestParams }) {
  try {
    const { id } = params;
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

    // Check if we can skip the validation check based on the last checked time
    // and the presence of newer relevant validations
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

    // Perform the validation check
    const isValid = await hasMatchingValidation(session);

    const updatedSession = await updateSessionValidation(id, Boolean(isValid));

    console.log(
      "Validation check completed for session ID:",
      id,
      "isValid:",
      isValid,
    );

    return NextResponse.json(
      {
        session: updatedSession,
      },
      { status: 200 },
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
