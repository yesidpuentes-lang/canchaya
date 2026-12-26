jest.mock("../../src/models/Inasistencia", () => ({
  find: jest.fn(),
}));

const Inasistencia = require("../../src/models/Inasistencia");
const { obtenerBloqueo } = require("../../src/services/inasistencias.service");

beforeEach(() => {
  jest.clearAllMocks();

  Inasistencia.find.mockReturnValue({
    sort: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue([]),
  });
});

describe("inasistencias.service · obtenerBloqueo", () => {
  test("una sola inasistencia no genera bloqueo", async () => {
    Inasistencia.find.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      lean: jest
        .fn()
        .mockResolvedValue([{ createdAt: new Date("2026-12-20T12:00:00Z") }]),
    });

    await expect(obtenerBloqueo("3001234567")).resolves.toBeNull();
  });

  test("dos inasistencias dentro de 12 meses generan bloqueo", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-26T17:00:00Z"));

    Inasistencia.find.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      lean: jest
        .fn()
        .mockResolvedValue([
          { createdAt: new Date("2026-12-24T17:00:00Z") },
          { createdAt: new Date("2026-12-20T17:00:00Z") },
        ]),
    });

    const resultado = await obtenerBloqueo("3001234567");

    expect(resultado.bloqueado).toBe(true);
    expect(resultado.inasistencias).toBe(2);
    expect(resultado.bloqueadoHasta).toEqual(new Date("2026-12-31T17:00:00Z"));

    jest.useRealTimers();
  });

  test("consulta únicamente las inasistencias de los últimos 12 meses", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-26T17:00:00Z"));

    await obtenerBloqueo("3001234567");

    expect(Inasistencia.find).toHaveBeenCalledWith({
      telefono: "3001234567",
      createdAt: {
        $gte: new Date("2025-12-26T17:00:00Z"),
        $lte: new Date("2026-12-26T17:00:00Z"),
      },
    });

    jest.useRealTimers();
  });

  test("un bloqueo vencido permite volver a operar", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-26T17:00:00Z"));

    Inasistencia.find.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      lean: jest
        .fn()
        .mockResolvedValue([
          { createdAt: new Date("2026-12-18T17:00:00Z") },
          { createdAt: new Date("2026-12-15T17:00:00Z") },
        ]),
    });

    await expect(obtenerBloqueo("3001234567")).resolves.toBeNull();

    jest.useRealTimers();
  });

  test("el bloqueo se calcula desde la inasistencia más reciente", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-26T17:00:00Z"));

    Inasistencia.find.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      lean: jest
        .fn()
        .mockResolvedValue([
          { createdAt: new Date("2026-12-25T17:00:00Z") },
          { createdAt: new Date("2026-12-20T17:00:00Z") },
        ]),
    });

    const resultado = await obtenerBloqueo("3001234567");

    expect(resultado.bloqueadoHasta).toEqual(new Date("2027-01-01T17:00:00Z"));

    jest.useRealTimers();
  });
});
