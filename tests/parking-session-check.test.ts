import { prisma } from "../src/lib/prisma";
import {
  POST,
  type CheckRequestParams,
} from "../src/app/api/parking-sessions/[id]/check/route";
import * as sessionService from "@/app/api/parking-sessions/services/session.service";
import * as validationService from "@/app/api/parking-validations/services/validation.service";
import * as workflowService from "@/app/api/parking-validations/services/workflow.service";
import type { NextRequest } from "next/server";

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
const fakeRequest = {} as NextRequest;
const makeRouteContext = (params: CheckRequestParams) => ({
  params: Promise.resolve(params),
});
const callCheckSession = (params: CheckRequestParams) =>
  POST(fakeRequest, makeRouteContext(params));

const waitForWorkflowCompletion = async (jobId: string) => {
  const timeoutMs = 5000;
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    const job = await workflowService.getValidationWorkflowJob(jobId);

    if (job && job.status !== "pending" && job.status !== "running") {
      return job;
    }

    await new Promise((resolve) => setTimeout(resolve, 20));
  }

  throw new Error("Validation workflow job did not complete in time");
};

const expectWorkflowUpdatedSession = async (
  response: Awaited<ReturnType<typeof POST>>,
  sessionId: string,
  expectedResult: boolean,
) => {
  const body = await response.json();
  expect(response.status).toBe(202);

  const job = body.job;

  const completedJob = await waitForWorkflowCompletion(job.id);
  expect(completedJob?.status).toBe("succeeded");
  expect(completedJob?.result).toBe(expectedResult);
  if (expectedResult) {
    expect(completedJob?.dmvStatus).toBe("succeeded");
    expect(completedJob?.dmvResult).toBe(true);
  } else {
    expect(completedJob?.dmvStatus).toBeNull();
    expect(completedJob?.dmvResult).toBeNull();
  }

  const updatedSession = await prisma.parkingSession.findUnique({
    where: { id: sessionId },
  });
  expect(updatedSession?.isValid).toBe(expectedResult);
  expect(updatedSession?.checkedAt).toBeTruthy();

  return {
    job,
    completedJob,
    updatedSession,
  };
};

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
      await prisma.validationWorkflow.deleteMany({
        where: { sessionId: { in: createdSessionIds } },
      });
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

    await expectWorkflowUpdatedSession(
      await callCheckSession({ id: session.id }),
      session.id,
      true,
    );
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

    await expectWorkflowUpdatedSession(
      await callCheckSession({ id: session.id }),
      session.id,
      false,
    );
  });

  it("returns 400 when session id is missing", async () => {
    const response = await POST(fakeRequest, makeRouteContext({ id: "" }));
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

    const response = await POST(
      fakeRequest,
      makeRouteContext({ id: "any-id" }),
    );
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

    await expectWorkflowUpdatedSession(
      await callCheckSession({ id: session.id }),
      session.id,
      true,
    );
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

    await expectWorkflowUpdatedSession(
      await callCheckSession({ id: session.id }),
      session.id,
      false,
    );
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

    const { updatedSession } = await expectWorkflowUpdatedSession(
      await callCheckSession({ id: session.id }),
      session.id,
      true,
    );

    expect(new Date(updatedSession?.checkedAt!).getTime()).toBeGreaterThan(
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

    const { updatedSession } = await expectWorkflowUpdatedSession(
      await callCheckSession({ id: session.id }),
      session.id,
      true,
    );

    expect(updatedSession?.isValid).toBe(true);
    expect(updatedSession?.checkedAt).toBeTruthy();
    expect(hasMatchingValidationSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledTimes(1);
  });
});
