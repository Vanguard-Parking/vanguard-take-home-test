import { NextResponse } from "next/server";
import { ApiError } from "./errors";

type ErrorBody = {
  error: {
    message: string;
    code: string;
    details?: Record<string, unknown>;
  };
};

export function jsonError(error: ApiError): NextResponse<ErrorBody>;
export function jsonError(
  message: string,
  status?: number,
  code?: string,
  details?: Record<string, unknown>,
): NextResponse<ErrorBody>;
export function jsonError(
  arg1: ApiError | string,
  status = 500,
  code = "internal_error",
  details?: Record<string, unknown>,
) {
  const apiError =
    typeof arg1 === "string"
      ? new ApiError(arg1, status, code, details)
      : arg1;

  return NextResponse.json(
    {
      error: {
        message: apiError.message,
        code: apiError.code,
        details: apiError.details,
      },
    },
    { status: apiError.status },
  );
}
