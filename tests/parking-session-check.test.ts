import { prisma } from "../src/lib/prisma";
import { POST } from "../src/app/api/parking-sessions/[id]/check/route";
import * as sessionService from "@/app/api/parking-sessions/services/session.service";
import * as validationService from "@/app/api/parking-validations/services/validation.service";

jest.mock("@/app/api/parking-sessions/services/session.service", () => {
  const actual = jest.requireActual(
    "@/app/api/parking-sessions/services/session.service",
  );
  return {
    ...actual,
    fetchSessionById: jest.fn(actual.fetchSessionById),
    updateSessionValidation: jest.fn(actual.updateSessionValidation),
  };
});

jest.mock("@/app/api/parking-validations/services/validation.service", () => {
  const actual = jest.requireActual(
    "@/app/api/parking-validations/services/validation.service",
  );
  return {
    ...actual,
    hasMatchingValidation: jest.fn(actual.hasMatchingValidation),
  };
});

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}));

const makeDate = (iso: string) => new Date(iso);

describe("POST /api/parking-sessions/:id/check", () => {
  const createdSessionIds: string[] = [];
  const createdValidationIds: string[] = [];
  let consoleErrorSpy: jest.SpyInstance;
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    createdSessionIds.length = 0;
    createdValidationIds.length = 0;
    jest.clearAllMocks();
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    consoleLogSpy = jest.spyOn(console, "log").mockImplementation(() => {});

    const fetchSpy = sessionService.fetchSessionById as jest.MockedFunction<
      typeof sessionService.fetchSessionById
    >;
    fetchSpy.mockImplementation((id) =>
      prisma.parkingSession.findUnique({ where: { id } }),
    );
  });

  afterEach(async () => {
    consoleErrorSpy.mockRestore();
    consoleLogSpy.mockRestore();
    if (createdValidationIds.length > 0) {
      await prisma.parkingValidation.deleteMany({
        where: { id: { in: createdValidationIds } },
      });
    }
    if (createdSessionIds.length > 0) {
      await prisma.parkingSession.deleteMany({
        where: { id: { in: createdSessionIds } },
      });
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("marks session valid when a matching validation overlaps the window", async () => {
    const session = await prisma.parkingSession.create({
      data: {
        lpn: "ABC123",
        locationName: "Lot A",
        startTime: makeDate("2024-01-01T10:00:00.000Z"),
        endTime: makeDate("2024-01-01T11:00:00.000Z"),
      },
    });
    createdSessionIds.push(session.id);

    const validation = await prisma.parkingValidation.create({
      data: {
        lpn: "ABC123",
        locationName: "Lot A",
        startTime: makeDate("2024-01-01T10:30:00.000Z"),
        endTime: makeDate("2024-01-01T10:45:00.000Z"),
      },
    });
    createdValidationIds.push(validation.id);

    const response = await POST({ params: { id: session.id } });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.session.isValid).toBe(true);
    expect(body.session.checkedAt).toBeTruthy();
  });

  it("marks session invalid when no overlapping validation exists", async () => {
    const session = await prisma.parkingSession.create({
      data: {
        lpn: "XYZ789",
        locationName: "Lot B",
        startTime: makeDate("2024-01-01T12:00:00.000Z"),
        endTime: makeDate("2024-01-01T13:00:00.000Z"),
      },
    });
    createdSessionIds.push(session.id);

    const validation = await prisma.parkingValidation.create({
      data: {
        lpn: "XYZ789",
        locationName: "Lot B",
        startTime: makeDate("2024-01-01T13:30:00.000Z"),
        endTime: makeDate("2024-01-01T14:00:00.000Z"),
      },
    });
    createdValidationIds.push(validation.id);

    const response = await POST({ params: { id: session.id } });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.session.isValid).toBe(false);
    expect(body.session.checkedAt).toBeTruthy();
  });

  it("returns 400 when session id is missing", async () => {
    const response = await POST({ params: { id: "" } });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatchObject({
      code: "invalid_param",
      message: "Missing session id",
    });
  });

  it("returns 500 when the check flow throws", async () => {
    const fetchSpy = jest
      .spyOn(sessionService, "fetchSessionById")
      .mockRejectedValueOnce(new Error("boom"));

    const response = await POST({ params: { id: "any-id" } });
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toMatchObject({
      code: "check_failed",
      message: "Failed to check parking session",
    });

    fetchSpy.mockRestore();
  });

  it("treats boundary overlap as valid when validation ends at session start", async () => {
    const session = await prisma.parkingSession.create({
      data: {
        lpn: "BOUND1",
        locationName: "Lot C",
        startTime: makeDate("2024-01-02T10:00:00.000Z"),
        endTime: makeDate("2024-01-02T11:00:00.000Z"),
      },
    });
    createdSessionIds.push(session.id);

    const validation = await prisma.parkingValidation.create({
      data: {
        lpn: "BOUND1",
        locationName: "Lot C",
        startTime: makeDate("2024-01-02T09:30:00.000Z"),
        endTime: makeDate("2024-01-02T10:00:00.000Z"),
      },
    });
    createdValidationIds.push(validation.id);

    const response = await POST({ params: { id: session.id } });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.session.isValid).toBe(true);
  });

  it("ignores validations with mismatched lpn or location", async () => {
    const session = await prisma.parkingSession.create({
      data: {
        lpn: "MISMATCH1",
        locationName: "Lot D",
        startTime: makeDate("2024-01-03T10:00:00.000Z"),
        endTime: makeDate("2024-01-03T11:00:00.000Z"),
      },
    });
    createdSessionIds.push(session.id);

    const validation1 = await prisma.parkingValidation.create({
      data: {
        lpn: "MISMATCH2",
        locationName: "Lot D",
        startTime: makeDate("2024-01-03T10:15:00.000Z"),
        endTime: makeDate("2024-01-03T10:45:00.000Z"),
      },
    });
    createdValidationIds.push(validation1.id);

    const validation2 = await prisma.parkingValidation.create({
      data: {
        lpn: "MISMATCH1",
        locationName: "Lot X",
        startTime: makeDate("2024-01-03T10:15:00.000Z"),
        endTime: makeDate("2024-01-03T10:45:00.000Z"),
      },
    });
    createdValidationIds.push(validation2.id);

    const response = await POST({ params: { id: session.id } });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.session.isValid).toBe(false);
  });

  it("recomputes when a newer relevant validation makes the session stale", async () => {
    const initialCheckedAt = makeDate("2024-01-01T00:00:00.000Z");
    const session = await prisma.parkingSession.create({
      data: {
        lpn: "STALE1",
        locationName: "Lot E",
        startTime: makeDate("2024-01-04T10:00:00.000Z"),
        endTime: makeDate("2024-01-04T11:00:00.000Z"),
        checkedAt: initialCheckedAt,
        isValid: false,
      },
    });
    createdSessionIds.push(session.id);

    const validation = await prisma.parkingValidation.create({
      data: {
        lpn: "STALE1",
        locationName: "Lot E",
        startTime: makeDate("2024-01-04T10:15:00.000Z"),
        endTime: makeDate("2024-01-04T10:45:00.000Z"),
      },
    });
    createdValidationIds.push(validation.id);

    const updateSpy =
      sessionService.updateSessionValidation as jest.MockedFunction<
        typeof sessionService.updateSessionValidation
      >;
    const fetchSpy = sessionService.fetchSessionById as jest.MockedFunction<
      typeof sessionService.fetchSessionById
    >;
    const hasMatchingValidationSpy =
      validationService.hasMatchingValidation as jest.MockedFunction<
        typeof validationService.hasMatchingValidation
      >;

    fetchSpy.mockResolvedValueOnce(session);

    const response = await POST({ params: { id: session.id } });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.session.isValid).toBe(true);
    expect(new Date(body.session.checkedAt).getTime()).toBeGreaterThan(
      initialCheckedAt.getTime(),
    );
    expect(hasMatchingValidationSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledTimes(1);
  });

  it("recomputes when checkedAt is null", async () => {
    const session = await prisma.parkingSession.create({
      data: {
        lpn: "NULLCHK1",
        locationName: "Lot F",
        startTime: makeDate("2024-01-05T10:00:00.000Z"),
        endTime: makeDate("2024-01-05T11:00:00.000Z"),
        checkedAt: null,
        isValid: null,
      },
    });
    createdSessionIds.push(session.id);

    const validation = await prisma.parkingValidation.create({
      data: {
        lpn: "NULLCHK1",
        locationName: "Lot F",
        startTime: makeDate("2024-01-05T10:15:00.000Z"),
        endTime: makeDate("2024-01-05T10:45:00.000Z"),
      },
    });
    createdValidationIds.push(validation.id);

    const updateSpy =
      sessionService.updateSessionValidation as jest.MockedFunction<
        typeof sessionService.updateSessionValidation
      >;
    const hasMatchingValidationSpy =
      validationService.hasMatchingValidation as jest.MockedFunction<
        typeof validationService.hasMatchingValidation
      >;

    const response = await POST({ params: { id: session.id } });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.session.isValid).toBe(true);
    expect(body.session.checkedAt).toBeTruthy();
    expect(hasMatchingValidationSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledTimes(1);
  });
});
