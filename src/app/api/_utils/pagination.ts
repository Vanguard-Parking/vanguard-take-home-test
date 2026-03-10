import { ApiError } from "./errors";

type Pagination = {
  limit: number;
  page: number;
  skip: number;
};

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 500;
const MIN_PAGE = 1;
const MIN_LIMIT = 1;

function parsePositiveInt(value: string | null, name: string) {
  if (value === null) return undefined;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    throw new ApiError(`Invalid ${name}`, 400, "invalid_param", {
      param: name,
    });
  }
  return parsed;
}

export function parsePagination(searchParams: URLSearchParams): Pagination {
  const limit =
    parsePositiveInt(searchParams.get("limit"), "limit") ?? DEFAULT_LIMIT;
  const page = parsePositiveInt(searchParams.get("page"), "page") ?? MIN_PAGE;

  if (limit < MIN_LIMIT) {
    throw new ApiError(`Invalid limit`, 400, "invalid_param", {
      param: "limit",
    });
  }
  if (limit > MAX_LIMIT) {
    throw new ApiError(
      `Limit exceeds maximum of ${MAX_LIMIT}`,
      400,
      "invalid_param",
      {
        param: "limit",
        max: MAX_LIMIT,
      },
    );
  }
  if (page < MIN_PAGE) {
    throw new ApiError(`Invalid page`, 400, "invalid_param", { param: "page" });
  }

  return {
    limit,
    page,
    skip: (page - 1) * limit,
  };
}
