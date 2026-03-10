import { GET } from "../src/app/api/parking-sessions/route";
import * as sessionService from "../src/app/api/parking-sessions/services/session.service";
import { NextRequest } from "next/server";

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}));

jest.mock("../src/app/api/parking-sessions/services/session.service", () => {
  const actual = jest.requireActual(
    "../src/app/api/parking-sessions/services/session.service",
  );
  return {
    ...actual,
    fetchAllSessions: jest.fn(actual.fetchAllSessions),
  };
});

const makeRequest = (query: string) =>
  ({
    nextUrl: new URL(`http://localhost/api/parking-sessions${query}`),
  }) as unknown as NextRequest;

describe("GET /api/parking-sessions", () => {
  let consoleErrorSpy: jest.SpyInstance;
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    consoleLogSpy = jest.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    consoleLogSpy.mockRestore();
  });

  it("returns 400 for invalid limit", async () => {
    const response = await GET(makeRequest("?limit=0"));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatchObject({
      code: "invalid_param",
      message: "Invalid limit",
    });
  });

  it("returns 400 when limit exceeds maximum", async () => {
    const response = await GET(makeRequest("?limit=999"));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatchObject({
      code: "invalid_param",
      message: "Limit exceeds maximum of 500",
    });
  });

  it("returns 400 for invalid page", async () => {
    const response = await GET(makeRequest("?page=-2"));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatchObject({
      code: "invalid_param",
      message: "Invalid page",
    });
  });

  it("returns 500 when the service throws", async () => {
    const fetchSpy =
      sessionService.fetchAllSessions as jest.MockedFunction<
        typeof sessionService.fetchAllSessions
      >;
    fetchSpy.mockRejectedValueOnce(new Error("db failed"));

    const response = await GET(makeRequest(""));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toMatchObject({
      code: "fetch_failed",
      message: "Failed to fetch parking sessions",
    });
  });
});
