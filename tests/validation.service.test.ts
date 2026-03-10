import { prisma } from "../src/lib/prisma";
import { hasMatchingValidation } from "../src/app/api/parking-validations/services/validation.service";
import { ParkingSession } from "@prisma/client";

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    parkingValidation: {
      findFirst: jest.fn(),
    },
  },
}));

const makeSession = (overrides: Partial<ParkingSession> = {}) =>
  ({
    id: "session-1",
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
    lpn: "ABC123",
    locationName: "Lot A",
    startTime: new Date("2024-01-01T10:00:00.000Z"),
    endTime: new Date("2024-01-01T11:00:00.000Z"),
    isValid: null,
    checkedAt: null,
    ...overrides,
  }) satisfies ParkingSession;

describe("hasMatchingValidation tie-breaking", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("uses deterministic tie-breaking order when multiple validations match", async () => {
    const findFirstMock = prisma.parkingValidation
      .findFirst as jest.MockedFunction<
      typeof prisma.parkingValidation.findFirst
    >;
    findFirstMock.mockResolvedValue(null);

    await hasMatchingValidation(makeSession());

    expect(findFirstMock).toHaveBeenCalledTimes(1);
    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [
          { startTime: "desc" },
          { endTime: "desc" },
          { createdAt: "desc" },
          { id: "asc" },
        ],
      }),
    );
  });

  it("returns true when findFirst resolves a matching validation", async () => {
    const findFirstMock = prisma.parkingValidation
      .findFirst as jest.MockedFunction<
      typeof prisma.parkingValidation.findFirst
    >;
    findFirstMock.mockResolvedValue({
      id: "val-1",
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-01T00:00:00.000Z"),
      lpn: "ABC123",
      locationName: "Lot A",
      startTime: new Date("2024-01-01T10:15:00.000Z"),
      endTime: new Date("2024-01-01T10:45:00.000Z"),
    });

    const result = await hasMatchingValidation(makeSession());

    expect(result).toBe(true);
  });

  it("returns false when findFirst resolves null", async () => {
    const findFirstMock = prisma.parkingValidation
      .findFirst as jest.MockedFunction<
      typeof prisma.parkingValidation.findFirst
    >;
    findFirstMock.mockResolvedValue(null);

    const result = await hasMatchingValidation(makeSession());

    expect(result).toBe(false);
  });
});
