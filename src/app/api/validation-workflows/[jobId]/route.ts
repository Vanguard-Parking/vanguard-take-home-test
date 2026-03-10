import { NextResponse } from "next/server";
import {
  getValidationWorkflowJob,
} from "@/app/api/parking-validations/services/workflow.service";
import { ApiError, isApiError } from "@/app/api/_utils/errors";
import { jsonError } from "@/app/api/_utils/response";

type Params = {
  jobId: string;
};

export async function GET({ params }: { params: Params }) {
  try {
    const job = await getValidationWorkflowJob(params.jobId);

    if (!job) {
      return jsonError("Validation workflow not found", 404, "not_found");
    }

    return NextResponse.json(job);
  } catch (error) {
    console.error("Failed to load validation workflow job:", error);
    if (isApiError(error)) {
      return jsonError(error);
    }
    return jsonError(
      new ApiError("Failed to load workflow status", 500, "load_failed"),
    );
  }
}
