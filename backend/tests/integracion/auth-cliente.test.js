const request = require("supertest");
const crearApp = require("../../src/app");
const Usuario = require("../../src/models/Usuario");
const { conectarBdPruebas, limpiarBd, cerrarBdPruebas } = require("../helpers");
const mongoose = require("mongoose");
const Inasistencia = require("../../src/models/Inasistencia");

const config = require("../../src/config");

const app = crearApp();

const ADMIN = {
  email: "admin@test.co",
  password: "ClaveSegura123",
};

const TELEFONO = "3001234567";
let admin;

beforeAll(async () => {
  await conectarBdPruebas();
});

beforeEach(async () => {
  await limpiarBd();
  admin = await Usuario.create({ nombre: "Admin", ...ADMIN });
});

afterAll(async () => {
  await cerrarBdPruebas();
});

describe("Autenticación de clientes mediante OTP", () => {
  test("solicitar código con teléfono válido devuelve un código de demostración", async () => {
    const res = await request(app)
      .post("/api/auth/cliente/solicitar-codigo")
      .send({ telefono: TELEFONO });

    expect(res.status).toBe(200);
    expect(res.body.mensaje).toBe(
      "Código generado. Verifique su teléfono para continuar."
    );
    expect(res.body.codigoDemo).toMatch(/^\d{6}$/);
  });

  test("con OTP_MODO_DEMO apagado el código no se expone en la respuesta", async () => {
    config.otpModoDemo = false;
    try {
      const res = await request(app)
        .post("/api/auth/cliente/solicitar-codigo")
        .send({ telefono: TELEFONO });

      expect(res.status).toBe(200);
      expect(res.body).not.toHaveProperty("codigoDemo");
    } finally {
      config.otpModoDemo = true;
    }
  });

  test("solicitar código con teléfono inválido responde 400", async () => {
    const res = await request(app)
      .post("/api/auth/cliente/solicitar-codigo")
      .send({ telefono: "abc" });

    expect(res.status).toBe(400);
    expect(res.body.error.codigo).toBe("DATOS_INVALIDOS");
  });

  test("un código incorrecto responde 401", async () => {
    await request(app)
      .post("/api/auth/cliente/solicitar-codigo")
      .send({ telefono: TELEFONO });

    const res = await request(app)
      .post("/api/auth/cliente/verificar-codigo")
      .send({ telefono: TELEFONO, codigo: "000000" });

    expect(res.status).toBe(401);
    expect(res.body.error.codigo).toBe("NO_AUTENTICADO");
  });

  test("un código correcto devuelve un token de cliente", async () => {
    const solicitud = await request(app)
      .post("/api/auth/cliente/solicitar-codigo")
      .send({ telefono: TELEFONO });

    const res = await request(app)
      .post("/api/auth/cliente/verificar-codigo")
      .send({
        telefono: TELEFONO,
        codigo: solicitud.body.codigoDemo,
      });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.tipo).toBe("Bearer");
    expect(res.body.cliente.telefono).toBe(TELEFONO);
  });

  test("un código verificado no puede reutilizarse", async () => {
    const solicitud = await request(app)
      .post("/api/auth/cliente/solicitar-codigo")
      .send({ telefono: TELEFONO });

    const datos = {
      telefono: TELEFONO,
      codigo: solicitud.body.codigoDemo,
    };

    const primero = await request(app)
      .post("/api/auth/cliente/verificar-codigo")
      .send(datos);

    const segundo = await request(app)
      .post("/api/auth/cliente/verificar-codigo")
      .send(datos);

    expect(primero.status).toBe(200);
    expect(segundo.status).toBe(401);
  });

  test("bloquea la verificación después de cinco intentos fallidos", async () => {
    await request(app)
      .post("/api/auth/cliente/solicitar-codigo")
      .send({ telefono: TELEFONO });

    for (let i = 0; i < 5; i += 1) {
      const res = await request(app)
        .post("/api/auth/cliente/verificar-codigo")
        .send({ telefono: TELEFONO, codigo: "000000" });

      expect(res.status).toBe(401);
    }

    const bloqueado = await request(app)
      .post("/api/auth/cliente/verificar-codigo")
      .send({ telefono: TELEFONO, codigo: "000000" });

    expect(bloqueado.status).toBe(429);
  });

  test("controla dos solicitudes OTP simultáneas para el mismo teléfono", async () => {
    const resultados = await Promise.all([
      request(app)
        .post("/api/auth/cliente/solicitar-codigo")
        .send({ telefono: TELEFONO }),

      request(app)
        .post("/api/auth/cliente/solicitar-codigo")
        .send({ telefono: TELEFONO }),
    ]);

    const exitosas = resultados.filter((res) => res.status === 200);
    const rechazadas = resultados.filter((res) => res.status === 429);

    expect(exitosas).toHaveLength(1);
    expect(rechazadas).toHaveLength(1);
  });

  test("solo permite una verificación entre dos solicitudes simultáneas", async () => {
    const solicitud = await request(app)
      .post("/api/auth/cliente/solicitar-codigo")
      .send({ telefono: TELEFONO });

    const datos = {
      telefono: TELEFONO,
      codigo: solicitud.body.codigoDemo,
    };

    const resultados = await Promise.all([
      request(app).post("/api/auth/cliente/verificar-codigo").send(datos),

      request(app).post("/api/auth/cliente/verificar-codigo").send(datos),
    ]);

    const exitosas = resultados.filter((res) => res.status === 200);
    const rechazadas = resultados.filter((res) => res.status === 401);

    expect(exitosas).toHaveLength(1);
    expect(rechazadas).toHaveLength(1);
    expect(exitosas[0].body.token).toEqual(expect.any(String));
  });

  test("bloquea solicitar y verificar OTP cuando el teléfono tiene dos inasistencias vigentes", async () => {
    const solicitud = await request(app)
      .post("/api/auth/cliente/solicitar-codigo")
      .send({ telefono: TELEFONO });

    expect(solicitud.status).toBe(200);

    await Inasistencia.create([
      {
        reserva: new mongoose.Types.ObjectId(),
        telefono: TELEFONO,
        registradaPor: admin._id,
      },
      {
        reserva: new mongoose.Types.ObjectId(),
        telefono: TELEFONO,
        registradaPor: admin._id,
      },
    ]);

    const nuevaSolicitud = await request(app)
      .post("/api/auth/cliente/solicitar-codigo")
      .send({ telefono: TELEFONO });

    expect(nuevaSolicitud.status).toBe(403);
    expect(nuevaSolicitud.body.error.codigo).toBe("PROHIBIDO");

    const verificacion = await request(app)
      .post("/api/auth/cliente/verificar-codigo")
      .send({
        telefono: TELEFONO,
        codigo: solicitud.body.codigoDemo,
      });

    expect(verificacion.status).toBe(403);
    expect(verificacion.body.error.codigo).toBe("PROHIBIDO");
  });

  test("impide solicitar otro código antes de 60 segundos", async () => {
    const primera = await request(app)
      .post("/api/auth/cliente/solicitar-codigo")
      .send({ telefono: TELEFONO });

    const segunda = await request(app)
      .post("/api/auth/cliente/solicitar-codigo")
      .send({ telefono: TELEFONO });

    expect(primera.status).toBe(200);
    expect(segunda.status).toBe(429);
  });
});
