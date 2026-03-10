import { prisma } from "../src/lib/prisma";
import * as sessionService from "@/app/api/parking-sessions/services/session.service";
import {
  scheduleValidationWorkflowJob,
  triggerValidationWorkflowProcessing,
} from "@/app/api/parking-validations/services/workflow.service";

jest.mock("@/app/api/parking-sessions/services/session.service", () => {
  const actual = jest.requireActual(
    "@/app/api/parking-sessions/services/session.service",
  );
  return {
    ...actual,
    updateSessionValidation: jest.fn(actual.updateSessionValidation),
  };
});

describe("Validation workflows", () => {
  const createdSessionIds: string[] = [];
  const createdWorkflowIds: string[] = [];

  const waitForWorkflowCompletion = async (jobId: string) => {
    const timeoutMs = 5000;
    const start = Date.now();

    while (Date.now() - start < timeoutMs) {
      const job = await prisma.validationWorkflow.findUnique({
        where: { id: jobId },
      });

      if (job && job.status !== "pending" && job.status !== "running") {
        return job;
      }

      await new Promise((resolve) => setTimeout(resolve, 20));
    }

    throw new Error("Validation workflow job did not complete in time");
  };

  afterEach(async () => {
    if (createdWorkflowIds.length > 0) {
      await prisma.validationWorkflow.deleteMany({
        where: { id: { in: createdWorkflowIds } },
      });
      createdWorkflowIds.length = 0;
    }

    if (createdSessionIds.length > 0) {
      await prisma.parkingSession.deleteMany({
        where: { id: { in: createdSessionIds } },
      });
      createdSessionIds.length = 0;
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("fails when the session cannot be read before processing", async () => {
    const session = await prisma.parkingSession.create({
      data: {
        lpn: "MISSING",
        locationName: "Lot Z",
        startTime: new Date("2024-01-12T10:00:00.000Z"),
        endTime: new Date("2024-01-12T11:00:00.000Z"),
      },
    });
    createdSessionIds.push(session.id);

    const findSpy = jest
      .spyOn(prisma.parkingSession, "findUnique")
      .mockResolvedValueOnce(null);

    const job = await scheduleValidationWorkflowJob(session.id);
    // Defensive: fail fast if job is null (should never happen)
    if (!job) throw new Error("scheduleValidationWorkflowJob returned null");
    createdWorkflowIds.push(job.id);

    const completedJob = await waitForWorkflowCompletion(job.id);

    expect(completedJob?.status).toBe("failed");
    expect(completedJob?.error).toMatch(/Parking session missing/);
    expect(completedJob?.dmvStatus).toBeNull();
    expect(completedJob?.result).toBeNull();

    findSpy.mockRestore();
  });

  it("fails if updating the session validation throws", async () => {
    const session = await prisma.parkingSession.create({
      data: {
        lpn: "FAULT1",
        locationName: "Lot E",
        startTime: new Date("2024-01-10T10:00:00.000Z"),
        endTime: new Date("2024-01-10T11:00:00.000Z"),
      },
    });
    createdSessionIds.push(session.id);

    const updateSpy =
      sessionService.updateSessionValidation as jest.MockedFunction<
        typeof sessionService.updateSessionValidation
      >;
    updateSpy.mockRejectedValueOnce(new Error("validation write failed"));

    const job = await scheduleValidationWorkflowJob(session.id);
    // Defensive: fail fast if job is null (should never happen)
    if (!job) throw new Error("scheduleValidationWorkflowJob returned null");
    createdWorkflowIds.push(job.id);

    const completedJob = await waitForWorkflowCompletion(job.id);

    expect(completedJob?.status).toBe("failed");
    expect(completedJob?.error).toMatch(/validation write failed/);
    expect(completedJob?.dmvStatus).toBeNull();
  });

  //End-to-end test covering the full lifecycle of a validation workflow job is in validation-workflow-route.test.ts since it requires API route integration to trigger the workflow processing
  it("runs a full end-to-end validation check job lifecycle", async () => {
    // Create a session and a matching validation
    const session = await prisma.parkingSession.create({
      data: {
        lpn: "E2E123",
        locationName: "Lot E2E",
        startTime: new Date("2024-03-10T10:00:00.000Z"),
        endTime: new Date("2024-03-10T11:00:00.000Z"),
      },
    });
    createdSessionIds.push(session.id);

    const validation = await prisma.parkingValidation.create({
      data: {
        lpn: "E2E123",
        locationName: "Lot E2E",
        startTime: new Date("2024-03-10T10:15:00.000Z"),
        endTime: new Date("2024-03-10T10:45:00.000Z"),
      },
    });

    // Schedule the validation workflow job
    const job = await scheduleValidationWorkflowJob(session.id);
    // Defensive: fail fast if job is null (should never happen)
    if (!job) throw new Error("scheduleValidationWorkflowJob returned null");
    createdWorkflowIds.push(job.id);

    // Wait for the job to complete
    const completedJob = await waitForWorkflowCompletion(job.id);

    // Assert job status transitions and results
    expect(completedJob).toBeTruthy();
    expect(["succeeded", "failed"]).toContain(completedJob.status);
    expect(completedJob.status).toBe("succeeded");
    expect(completedJob.result).toBe(true);
    expect(completedJob.dmvStatus).toBe("succeeded");
    expect(completedJob.dmvResult).toBe(true);
    expect(completedJob.completedAt).toBeTruthy();

    // Assert session is updated
    const updatedSession = await prisma.parkingSession.findUnique({
      where: { id: session.id },
    });
    expect(updatedSession?.isValid).toBe(true);
    expect(updatedSession?.checkedAt).toBeTruthy();
  });
});
