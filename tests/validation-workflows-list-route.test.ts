import { GET } from "../src/app/api/validation-workflows/route";
import { prisma } from "../src/lib/prisma";

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}));

const makeRequest = (query: string) =>
  ({
    nextUrl: new URL(`http://localhost/api/validation-workflows${query}`),
  }) as Parameters<typeof GET>[0];

describe("GET /api/validation-workflows", () => {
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

  it("returns workflow jobs", async () => {
    const session1 = await prisma.parkingSession.create({
      data: {
        lpn: "LIST1",
        locationName: "Lot Z",
        startTime: new Date("2024-01-08T10:00:00.000Z"),
        endTime: new Date("2024-01-08T11:00:00.000Z"),
      },
    });
    const session2 = await prisma.parkingSession.create({
      data: {
        lpn: "LIST2",
        locationName: "Lot Y",
        startTime: new Date("2024-01-09T10:00:00.000Z"),
        endTime: new Date("2024-01-09T11:00:00.000Z"),
      },
    });

    await prisma.validationWorkflow.create({
      data: {
        sessionId: session1.id,
        status: "succeeded",
        result: true,
        progress: "Validation complete",
      },
    });
    await prisma.validationWorkflow.create({
      data: {
        sessionId: session2.id,
        status: "succeeded",
        result: true,
        progress: "Validation complete",
      },
    });

    createdSessionIds.push(session1.id, session2.id);

    const response = await GET(makeRequest(""));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(body)).toBe(true);
    // Check that both workflows are present, regardless of order
    const sessionIds = body.map((w: any) => w.sessionId);
    expect(sessionIds).toContain(session1.id);
    expect(sessionIds).toContain(session2.id);
    const lpnSet = new Set(body.map((w: any) => w.session?.lpn));
    expect(lpnSet).toContain("LIST1");
    expect(lpnSet).toContain("LIST2");
  });

  it("returns 400 when limit is invalid", async () => {
    const response = await GET(makeRequest("?limit=0"));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatchObject({
      code: "invalid_param",
      message: "Invalid limit",
    });
  });
});
