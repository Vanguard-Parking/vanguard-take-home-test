import { GET } from "../src/app/api/parking-validations/route";
import { prisma } from "../src/lib/prisma";
import { NextRequest } from "next/server";

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}));

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    parkingValidation: {
      findMany: jest.fn(),
    },
  },
}));

const makeRequest = (query: string) =>
  ({
    nextUrl: new URL(`http://localhost/api/parking-validations${query}`),
  }) as unknown as NextRequest;

describe("GET /api/parking-validations", () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("returns 400 for invalid limit", async () => {
    const response = await GET(makeRequest("?limit=abc"));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatchObject({
      code: "invalid_param",
      message: "Invalid limit",
    });
  });

  it("returns 400 for invalid page", async () => {
    const response = await GET(makeRequest("?page=0"));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatchObject({
      code: "invalid_param",
      message: "Invalid page",
    });
  });

  it("returns 500 when prisma throws", async () => {
    const findManyMock = prisma.parkingValidation
      .findMany as jest.MockedFunction<
      typeof prisma.parkingValidation.findMany
    >;
    findManyMock.mockRejectedValueOnce(new Error("db failed"));

    const response = await GET(makeRequest(""));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toMatchObject({
      code: "fetch_failed",
      message: "Failed to fetch parking validations",
    });
  });
});
