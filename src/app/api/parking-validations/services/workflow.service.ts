import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { updateSessionValidation } from "@/app/api/parking-sessions/services/session.service";
import { hasMatchingValidation } from "@/app/api/parking-validations/services/validation.service";

export type ValidationWorkflowJob = Awaited<
  ReturnType<typeof prisma.validationWorkflow.findUnique>
>;

export type ValidationWorkflowStatus =
  | "pending"
  | "running"
  | "succeeded"
  | "failed";

export type ValidationWorkflowWithSession =
  Prisma.ValidationWorkflowGetPayload<{ include: { session: true } }>;

const PROGRESS_MESSAGES = {
  queued: "Queued for validation",
  fetching: "Fetching session data",
  validating: "Running validation checks",
  completed: "Validation complete",
  failed: "Validation failed",
};

const DMV_PROGRESS_MESSAGES = {
  queued: "Queued for DMV check",
  running: "Running DMV check",
  completed: "DMV check complete",
  failed: "DMV check failed",
};

const DMV_SIMULATION_DELAY_MS = 75;

let isProcessingWorkflow = false;

export async function scheduleValidationWorkflowJob(sessionId: string) {
  try {
    const job = await prisma.validationWorkflow.create({
      data: {
        sessionId,
        progress: PROGRESS_MESSAGES.queued,
      },
    });
    void triggerValidationWorkflowProcessing();
    return job;
  } catch (error: any) {
    // Check for unique constraint violation (Prisma error code 'P2002')
    if (
      error &&
      typeof error === "object" &&
      error.code === "P2002" &&
      Array.isArray(error.meta?.target) &&
      error.meta.target.includes("session_id")
    ) {
      // Fetch and return the existing job for this session
      const existingJob = await prisma.validationWorkflow.findFirst({
        where: { sessionId },
      });
      return existingJob;
    }
    throw error;
  }
}

export async function getValidationWorkflowJob(jobId: string) {
  return prisma.validationWorkflow.findUnique({
    where: { id: jobId },
    include: { session: true },
  });
}

export async function listValidationWorkflowJobs(options?: { limit?: number }) {
  const limit = options?.limit ?? 20;
  return prisma.validationWorkflow.findMany({
    take: limit,
    orderBy: { createdAt: "desc" },
    include: { session: true },
  });
}

export async function triggerValidationWorkflowProcessing() {
  if (isProcessingWorkflow) return;
  isProcessingWorkflow = true;

  try {
    while (true) {
      const job = await prisma.validationWorkflow.findFirst({
        where: { status: "pending" },
        orderBy: { createdAt: "asc" },
      });

      if (!job) break;

      await processValidationWorkflowJob(job);
    }
  } finally {
    isProcessingWorkflow = false;
  }
}

async function processValidationWorkflowJob(job: {
  id: string;
  sessionId: string;
}) {
  const now = new Date();
  await prisma.validationWorkflow.update({
    where: { id: job.id },
    data: { status: "running", startedAt: now },
  });

  try {
    await retryWithBackoff(
      async () => {
        await prisma.validationWorkflow.update({
          where: { id: job.id },
          data: { progress: PROGRESS_MESSAGES.fetching },
        });

        const session = await prisma.parkingSession.findUnique({
          where: { id: job.sessionId },
        });

        if (!session) {
          await prisma.validationWorkflow.update({
            where: { id: job.id },
            data: {
              status: "failed",
              error: "Parking session missing",
              completedAt: new Date(),
              progress: PROGRESS_MESSAGES.failed,
              dmvStatus: null,
              dmvProgress: null,
              dmvResult: null,
              dmvError: null,
              dmvCompletedAt: null,
              dmvStartedAt: null,
              result: null,
            },
          });
          return;
        }

        await prisma.validationWorkflow.update({
          where: { id: job.id },
          data: { progress: PROGRESS_MESSAGES.validating },
        });

        let isValid: boolean;
        try {
          isValid = Boolean(await hasMatchingValidation(session));
          await updateSessionValidation(session.id, isValid);
        } catch (err) {
          await prisma.validationWorkflow.update({
            where: { id: job.id },
            data: {
              status: "failed",
              error:
                err instanceof Error ? err.message : "validation write failed",
              completedAt: new Date(),
              progress: PROGRESS_MESSAGES.failed,
              dmvStatus: null,
              dmvProgress: null,
              dmvResult: null,
              dmvError: null,
              dmvCompletedAt: null,
              dmvStartedAt: null,
              result: null,
            },
          });
          return;
        }

        // If the session is valid, we simulate an additional DMV check step
        if (isValid === true) {
          await prisma.validationWorkflow.update({
            where: { id: job.id },
            data: {
              result: isValid,
              progress: PROGRESS_MESSAGES.completed,
              dmvStatus: "pending",
              dmvProgress: DMV_PROGRESS_MESSAGES.queued,
            },
          });
          try {
            await processDmvCheckJob(job.id);
          } catch (dmvError) {
            // DMV phase failed, mark job as failed
            await prisma.validationWorkflow.update({
              where: { id: job.id },
              data: {
                status: "failed",
                error:
                  dmvError instanceof Error
                    ? dmvError.message
                    : "DMV check failed",
                completedAt: new Date(),
                progress: DMV_PROGRESS_MESSAGES.failed,
              },
            });
            return;
          }
        } else {
          // Always mark the job as succeeded with result false and clear DMV fields
          await prisma.validationWorkflow.update({
            where: { id: job.id },
            data: {
              status: "succeeded",
              result: false,
              progress: PROGRESS_MESSAGES.completed,
              dmvStatus: null,
              dmvProgress: null,
              dmvResult: null,
              dmvError: null,
              dmvCompletedAt: null,
              dmvStartedAt: null,
              completedAt: new Date(),
            },
          });
        }
      },
      3, // maxRetries
      100, // initialDelayMs
    );
  } catch (error) {
    console.error("Workflow job failed:", error);
    //Terminate the workflow with failure status and log the error
    await prisma.validationWorkflow.update({
      where: { id: job.id },
      data: {
        status: "failed",
        error:
          error instanceof Error
            ? error.message
            : "validation processing failed",
        completedAt: new Date(),
        progress: PROGRESS_MESSAGES.failed,
      },
    });
  }
}

// Generic retry with exponential backoff
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  initialDelayMs = 100,
): Promise<T> {
  let attempt = 0;
  let delay = initialDelayMs;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      attempt++;
      if (attempt > maxRetries) throw err;
      await new Promise((res) => setTimeout(res, delay));
      delay *= 2;
    }
  }
}

export async function processDmvCheckJob(jobId: string) {
  const startedAt = new Date();
  await prisma.validationWorkflow.update({
    where: { id: jobId },
    data: {
      dmvStatus: "running",
      dmvProgress: DMV_PROGRESS_MESSAGES.running,
      dmvStartedAt: startedAt,
      dmvError: null,
    },
  });

  try {
    await retryWithBackoff(
      async () => {
        await new Promise<void>((resolve) =>
          setTimeout(resolve, DMV_SIMULATION_DELAY_MS),
        );
        // Simulate DMV check logic here. Throw to simulate failure.
      },
      3, // maxRetries
      100, // initialDelayMs
    );

    await prisma.validationWorkflow.update({
      where: { id: jobId },
      data: {
        dmvStatus: "succeeded",
        dmvResult: true,
        dmvProgress: DMV_PROGRESS_MESSAGES.completed,
        dmvCompletedAt: new Date(),
        status: "succeeded",
        completedAt: new Date(),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "DMV check failed";
    await prisma.validationWorkflow.update({
      where: { id: jobId },
      data: {
        dmvStatus: "failed",
        dmvProgress: DMV_PROGRESS_MESSAGES.failed,
        dmvError: message,
        dmvCompletedAt: new Date(),
        status: "failed",
        error: message,
        progress: DMV_PROGRESS_MESSAGES.failed,
        completedAt: new Date(),
      },
    });
  }
}
