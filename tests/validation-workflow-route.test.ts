import { GET } from "../src/app/api/validation-workflows/[jobId]/route";
import { prisma } from "../src/lib/prisma";

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}));

const makeRequest = (jobId: string) =>
  ({
    params: { jobId },
  }) as Parameters<typeof GET>[0];

describe("GET /api/validation-workflows/[jobId]", () => {
  const createdSessionIds: string[] = [];

  beforeEach(() => {
    createdSessionIds.length = 0;
  });

  afterEach(async () => {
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

  it("returns the workflow job", async () => {
    const session = await prisma.parkingSession.create({
      data: {
        lpn: "WF",
        locationName: "Lot H",
        startTime: new Date("2024-01-07T10:00:00.000Z"),
        endTime: new Date("2024-01-07T11:00:00.000Z"),
      },
    });

    const job = await prisma.validationWorkflow.create({
      data: {
        sessionId: session.id,
      },
    });

    createdSessionIds.push(session.id);

    const response = await GET(makeRequest(job.id));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.id).toBe(job.id);
    expect(body.sessionId).toBe(session.id);
  });

  it("returns 404 when the workflow job does not exist", async () => {
    const response = await GET(makeRequest("missing"));
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error).toMatchObject({
      code: "not_found",
      message: "Validation workflow not found",
    });
  });
});
