const request = require("supertest");
const crearApp = require("../../src/app");
const Usuario = require("../../src/models/Usuario");
const mongoose = require("mongoose");
const Reserva = require("../../src/models/Reserva");
const Inasistencia = require("../../src/models/Inasistencia");
const {
  conectarBdPruebas,
  limpiarBd,
  cerrarBdPruebas,
  enDias,
} = require("../helpers");

const app = crearApp();
const ADMIN = { email: "admin@test.co", password: "ClaveSegura123" };
const CANCHA = {
  nombre: "Cancha de Pruebas",
  deporte: "futbol5",
  ubicacion: "Calle 1 # 2-3",
  precioHora: 80000,
  horaApertura: "06:00",
  horaCierre: "22:00",
};
const FECHA = enDias(5);

let token;
let canchaId;
let admin;

function reserva(extra = {}) {
  return {
    cancha: canchaId,
    clienteNombre: "Cliente Prueba",
    clienteTelefono: "3001234567",
    fecha: FECHA,
    horaInicio: "19:00",
    horaFin: "21:00",
    ...extra,
  };
}

async function crearReserva(datos = {}) {
  return request(app)
    .post("/api/reservas")
    .set("Authorization", `Bearer ${token}`)
    .send(reserva(datos));
}

async function autenticarCliente(telefono) {
  const solicitud = await request(app)
    .post("/api/auth/cliente/solicitar-codigo")
    .send({ telefono });

  const verificacion = await request(app)
    .post("/api/auth/cliente/verificar-codigo")
    .send({
      telefono,
      codigo: solicitud.body.codigoDemo,
    });

  return verificacion.body.token;
}

beforeAll(async () => {
  await conectarBdPruebas();
});

beforeEach(async () => {
  await limpiarBd();
  admin = await Usuario.create({ nombre: "Admin", ...ADMIN });
  const login = await request(app).post("/api/auth/login").send(ADMIN);
  token = login.body.token;
  const cancha = await request(app)
    .post("/api/canchas")
    .set("Authorization", `Bearer ${token}`)
    .send(CANCHA);
  canchaId = cancha.body._id;
});

afterAll(async () => {
  await cerrarBdPruebas();
});

describe("Sistema y autenticación", () => {
  test("GET /api/health responde 200 con la base de datos conectada", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ estado: "ok", baseDeDatos: "conectada" });
  });

  test("POST /api/auth/login con credenciales válidas devuelve un JWT", async () => {
    const res = await request(app).post("/api/auth/login").send(ADMIN);
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.usuario).not.toHaveProperty("password");
  });

  test("POST /api/auth/login con contraseña incorrecta responde 401", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ ...ADMIN, password: "otra" });
    expect(res.status).toBe(401);
    expect(res.body.error.codigo).toBe("CREDENCIALES_INVALIDAS");
  });

  test("crear una cancha sin token responde 401", async () => {
    const res = await request(app)
      .post("/api/canchas")
      .send({ ...CANCHA, nombre: "Otra" });
    expect(res.status).toBe(401);
  });
});

describe("CRUD de canchas", () => {
  test("lista, obtiene y actualiza una cancha", async () => {
    const lista = await request(app).get(
      "/api/canchas?deporte=futbol5&activa=true"
    );
    expect(lista.status).toBe(200);
    expect(lista.body).toHaveLength(1);

    const detalle = await request(app).get(`/api/canchas/${canchaId}`);
    expect(detalle.status).toBe(200);
    expect(detalle.body.nombre).toBe(CANCHA.nombre);

    const act = await request(app)
      .put(`/api/canchas/${canchaId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ precioHora: 100000 });
    expect(act.status).toBe(200);
    expect(act.body.precioHora).toBe(100000);
  });

  test("datos inválidos responden 400 con el detalle por campo", async () => {
    const res = await request(app)
      .post("/api/canchas")
      .set("Authorization", `Bearer ${token}`)
      .send({ nombre: "X", deporte: "golf", precioHora: -5 });
    expect(res.status).toBe(400);
    const campos = res.body.error.detalles.map((d) => d.campo);
    expect(campos).toEqual(
      expect.arrayContaining(["nombre", "deporte", "ubicacion", "precioHora"])
    );
  });

  test("un nombre de cancha repetido responde 409", async () => {
    const res = await request(app)
      .post("/api/canchas")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...CANCHA, nombre: "cancha de pruebas" });
    expect(res.status).toBe(409);
    expect(res.body.error.codigo).toBe("DUPLICADO");
  });

  test("una cancha inexistente responde 404 y un id mal formado 400", async () => {
    expect(
      (await request(app).get("/api/canchas/66a1f0c2e4b0a1b2c3d4e5f6")).status
    ).toBe(404);
    expect((await request(app).get("/api/canchas/123")).status).toBe(400);
  });

  test("no se elimina una cancha con reservas pendientes (409); sin ellas responde 204", async () => {
    const r = await crearReserva();
    const conReserva = await request(app)
      .delete(`/api/canchas/${canchaId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(conReserva.status).toBe(409);

    await request(app)
      .patch(`/api/reservas/${r.body._id}/cancelar`)
      .set("Authorization", `Bearer ${token}`);
    const sinReserva = await request(app)
      .delete(`/api/canchas/${canchaId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(sinReserva.status).toBe(204);
    const canchaConservada = await request(app).get(`/api/canchas/${canchaId}`);

    expect(canchaConservada.status).toBe(200);
    expect(canchaConservada.body.activa).toBe(false);

    const reservaConservada = await request(app)
      .get(`/api/reservas/${r.body._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(reservaConservada.status).toBe(200);
    expect(reservaConservada.body.estado).toBe("cancelada");
  });
});

describe("CRUD de reservas y regla de horarios", () => {
  test("un cliente solo puede listar y consultar sus propias reservas", async () => {
    const reservaA = await crearReserva({
      clienteTelefono: "3001234567",
      horaInicio: "08:00",
      horaFin: "09:00",
    });

    const reservaB = await crearReserva({
      clienteTelefono: "3107654321",
      horaInicio: "10:00",
      horaFin: "11:00",
    });

    expect(reservaA.status).toBe(201);
    expect(reservaB.status).toBe(201);

    const tokenCliente = await autenticarCliente("3001234567");

    const lista = await request(app)
      .get("/api/reservas")
      .set("Authorization", `Bearer ${tokenCliente}`);

    expect(lista.status).toBe(200);
    expect(lista.body).toHaveLength(1);
    expect(lista.body[0]._id).toBe(reservaA.body._id);

    const propia = await request(app)
      .get(`/api/reservas/${reservaA.body._id}`)
      .set("Authorization", `Bearer ${tokenCliente}`);

    expect(propia.status).toBe(200);

    const ajena = await request(app)
      .get(`/api/reservas/${reservaB.body._id}`)
      .set("Authorization", `Bearer ${tokenCliente}`);

    expect(ajena.status).toBe(404);
  });

  test("un cliente crea reservas con su teléfono verificado y no puede alterar campos protegidos", async () => {
    const telefono = "3001234567";
    const tokenCliente = await autenticarCliente(telefono);

    const creada = await request(app)
      .post("/api/reservas")
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send({
        cancha: canchaId,
        clienteNombre: "Cliente OTP",
        fecha: FECHA,
        horaInicio: "08:00",
        horaFin: "09:00",
        clienteTelefono: "3107654321",
      });

    expect(creada.status).toBe(201);
    expect(creada.body.clienteTelefono).toBe(telefono);

    const cambiarTelefono = await request(app)
      .put(`/api/reservas/${creada.body._id}`)
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send({ clienteTelefono: "3107654321" });

    expect(cambiarTelefono.status).toBe(403);

    const cambiarEstado = await request(app)
      .put(`/api/reservas/${creada.body._id}`)
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send({ estado: "cancelada" });

    expect(cambiarEstado.status).toBe(403);
  });

  test("un cliente no puede modificar ni cancelar reservas de otro teléfono", async () => {
    const propia = await crearReserva({
      clienteTelefono: "3001234567",
      horaInicio: "08:00",
      horaFin: "09:00",
    });

    const ajena = await crearReserva({
      clienteTelefono: "3107654321",
      horaInicio: "10:00",
      horaFin: "11:00",
    });

    const tokenCliente = await autenticarCliente("3001234567");

    const modificar = await request(app)
      .put(`/api/reservas/${ajena.body._id}`)
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send({ clienteNombre: "Intento de modificación" });

    expect(modificar.status).toBe(404);

    const cancelar = await request(app)
      .patch(`/api/reservas/${ajena.body._id}/cancelar`)
      .set("Authorization", `Bearer ${tokenCliente}`);

    expect(cancelar.status).toBe(404);

    const consultaAdmin = await request(app)
      .get(`/api/reservas/${ajena.body._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(consultaAdmin.status).toBe(200);
    expect(consultaAdmin.body.estado).toBe("confirmada");
    expect(propia.status).toBe(201);
  });

  test("un cliente puede crear máximo dos reservas futuras confirmadas", async () => {
    const telefono = "3001234567";
    const tokenCliente = await autenticarCliente(telefono);

    const primera = await request(app)
      .post("/api/reservas")
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send(reserva({ horaInicio: "08:00", horaFin: "09:00" }));

    const segunda = await request(app)
      .post("/api/reservas")
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send(reserva({ horaInicio: "10:00", horaFin: "11:00" }));

    const tercera = await request(app)
      .post("/api/reservas")
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send(reserva({ horaInicio: "12:00", horaFin: "13:00" }));

    expect(primera.status).toBe(201);
    expect(segunda.status).toBe(201);
    expect(tercera.status).toBe(409);
    expect(tercera.body.error.codigo).toBe("LIMITE_RESERVAS_FUTURAS");
  });

  test("al modificar una reserva no se cuenta a sí misma en el límite", async () => {
    const telefono = "3001234567";
    const tokenCliente = await autenticarCliente(telefono);

    const creada = await request(app)
      .post("/api/reservas")
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send(reserva({ horaInicio: "08:00", horaFin: "09:00" }));

    expect(creada.status).toBe(201);

    const modificar = await request(app)
      .put(`/api/reservas/${creada.body._id}`)
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send({ horaInicio: "09:00", horaFin: "10:00" });

    expect(modificar.status).toBe(200);
    expect(modificar.body.horaInicio).toBe("09:00");
  });

  test("las reservas canceladas no cuentan para el límite de reservas futuras", async () => {
    const telefono = "3001234567";

    const primera = await crearReserva({
      clienteTelefono: telefono,
      horaInicio: "08:00",
      horaFin: "09:00",
    });

    const segunda = await crearReserva({
      clienteTelefono: telefono,
      horaInicio: "10:00",
      horaFin: "11:00",
    });

    expect(primera.status).toBe(201);
    expect(segunda.status).toBe(201);

    const cancelar = await request(app)
      .patch(`/api/reservas/${segunda.body._id}/cancelar`)
      .set("Authorization", `Bearer ${token}`);

    expect(cancelar.status).toBe(200);
    expect(cancelar.body.estado).toBe("cancelada");

    const tokenCliente = await autenticarCliente(telefono);

    const tercera = await request(app)
      .post("/api/reservas")
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send(reserva({ horaInicio: "12:00", horaFin: "13:00" }));

    expect(tercera.status).toBe(201);
  });

  test("crea una reserva (201) y calcula el valor total", async () => {
    const res = await crearReserva();
    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/reservas/${res.body._id}`);
    expect(res.body.valorTotal).toBe(160000);
    expect(res.body.estado).toBe("confirmada");
    expect(res.body.cancha.nombre).toBe(CANCHA.nombre);
  });

  test("una reserva que se cruza con otra confirmada responde 409", async () => {
    await crearReserva();
    const cruce = await crearReserva({ horaInicio: "20:00", horaFin: "22:00" });
    expect(cruce.status).toBe(409);
    expect(cruce.body.error.codigo).toBe("HORARIO_OCUPADO");

    // Un horario contiguo (21:00-22:00) sí está permitido.
    const contigua = await crearReserva({
      horaInicio: "21:00",
      horaFin: "22:00",
    });
    expect(contigua.status).toBe(201);
  });

  test("cancelar una reserva libera el horario", async () => {
    const r = await crearReserva();
    const cancelada = await request(app)
      .patch(`/api/reservas/${r.body._id}/cancelar`)
      .set("Authorization", `Bearer ${token}`);
    expect(cancelada.status).toBe(200);
    expect(cancelada.body.estado).toBe("cancelada");

    const nueva = await crearReserva();
    expect(nueva.status).toBe(201);
  });

  test("un cliente no puede modificar ni cancelar nuevamente una reserva cancelada", async () => {
    const telefono = "3001234567";

    const creada = await crearReserva({
      clienteTelefono: telefono,
      horaInicio: "08:00",
      horaFin: "09:00",
    });

    const tokenCliente = await autenticarCliente(telefono);

    // El cliente cancela su propia reserva.
    const cancelar = await request(app)
      .patch(`/api/reservas/${creada.body._id}/cancelar`)
      .set("Authorization", `Bearer ${tokenCliente}`);

    expect(cancelar.status).toBe(200);
    expect(cancelar.body.estado).toBe("cancelada");

    // No puede modificar una reserva cancelada.
    const modificar = await request(app)
      .put(`/api/reservas/${creada.body._id}`)
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send({ clienteNombre: "Nombre actualizado" });

    expect(modificar.status).toBe(403);

    // Tampoco puede cancelarla nuevamente.
    const cancelarNuevamente = await request(app)
      .patch(`/api/reservas/${creada.body._id}/cancelar`)
      .set("Authorization", `Bearer ${tokenCliente}`);

    expect(cancelarNuevamente.status).toBe(403);

    // El administrador conserva la posibilidad de modificarla.
    const modificarAdmin = await request(app)
      .put(`/api/reservas/${creada.body._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ clienteNombre: "Nombre actualizado" });

    expect(modificarAdmin.status).toBe(200);
    expect(modificarAdmin.body.estado).toBe("cancelada");
    expect(modificarAdmin.body.clienteNombre).toBe("Nombre actualizado");
  });

  test("rechaza horarios inválidos, fuera de atención o en el pasado (400)", async () => {
    const casos = [
      [reserva({ horaInicio: "21:00", horaFin: "20:00" }), "HORARIO_INVALIDO"],
      [reserva({ horaInicio: "21:00", horaFin: "23:00" }), "FUERA_DE_HORARIO"],
      [reserva({ fecha: "2020-01-01" }), "FECHA_PASADA"],
      [reserva({ clienteTelefono: "abc" }), "DATOS_INVALIDOS"],
    ];
    for (const [cuerpo, codigo] of casos) {
      const res = await crearReserva(cuerpo);
      expect(res.status).toBe(400);
      expect(res.body.error.codigo).toBe(codigo);
    }
  });

  test("modificar una reserva revalida la disponibilidad y recalcula el valor", async () => {
    const a = await crearReserva();
    const b = await crearReserva({
      horaInicio: "08:00",
      horaFin: "09:00",
    });

    const choque = await request(app)
      .put(`/api/reservas/${b.body._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ horaInicio: "20:00", horaFin: "21:00" });
    expect(choque.status).toBe(409);

    const ok = await request(app)
      .put(`/api/reservas/${b.body._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ horaInicio: "08:00", horaFin: "09:30" });
    expect(ok.status).toBe(200);
    expect(ok.body.valorTotal).toBe(120000);

    // Cambiar solo el nombre de la propia reserva no choca consigo misma.
    const mismo = await request(app)
      .put(`/api/reservas/${a.body._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ clienteNombre: "Nuevo Nombre" });
    expect(mismo.status).toBe(200);
  });

  test("eliminar una reserva exige administrador y conserva el historial como cancelada", async () => {
    const r = await crearReserva();

    expect(
      (await request(app).delete(`/api/reservas/${r.body._id}`)).status
    ).toBe(401);

    const eliminar = await request(app)
      .delete(`/api/reservas/${r.body._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(eliminar.status).toBe(204);

    const consulta = await request(app)
      .get(`/api/reservas/${r.body._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(consulta.status).toBe(200);
    expect(consulta.body.estado).toBe("cancelada");
  });

  test("solo el administrador puede registrar inasistencias y no permite duplicados", async () => {
    const reservaPasada = await Reserva.create({
      cancha: canchaId,
      clienteNombre: "Cliente Inasistencia",
      clienteTelefono: "3001234567",
      fecha: enDias(-1),
      horaInicio: "10:00",
      horaFin: "11:00",
      valorTotal: 80000,
      estado: "confirmada",
    });

    const tokenCliente = await autenticarCliente("3001234567");

    const sinToken = await request(app).patch(
      `/api/reservas/${reservaPasada._id}/inasistencia`
    );

    expect(sinToken.status).toBe(401);

    const cliente = await request(app)
      .patch(`/api/reservas/${reservaPasada._id}/inasistencia`)
      .set("Authorization", `Bearer ${tokenCliente}`);

    expect(cliente.status).toBe(403);

    const registrada = await request(app)
      .patch(`/api/reservas/${reservaPasada._id}/inasistencia`)
      .set("Authorization", `Bearer ${token}`);

    expect(registrada.status).toBe(201);
    expect(registrada.body.telefono).toBe("3001234567");

    const guardada = await Inasistencia.findOne({
      reserva: reservaPasada._id,
    });

    expect(guardada).not.toBeNull();
    expect(guardada.registradaPor.toString()).toBe(admin._id.toString());

    const duplicada = await request(app)
      .patch(`/api/reservas/${reservaPasada._id}/inasistencia`)
      .set("Authorization", `Bearer ${token}`);

    expect(duplicada.status).toBe(409);
  });

  test("no permite registrar una inasistencia antes de finalizar la reserva", async () => {
    const creada = await crearReserva();

    expect(creada.status).toBe(201);

    const respuesta = await request(app)
      .patch(`/api/reservas/${creada.body._id}/inasistencia`)
      .set("Authorization", `Bearer ${token}`);

    expect(respuesta.status).toBe(409);
  });

  test("un teléfono bloqueado no puede crear ni modificar reservas aunque tenga JWT vigente", async () => {
    const telefono = "3001234567";

    const existente = await crearReserva({
      clienteTelefono: telefono,
      horaInicio: "08:00",
      horaFin: "09:00",
    });

    expect(existente.status).toBe(201);

    const tokenCliente = await autenticarCliente(telefono);

    await Inasistencia.create([
      {
        reserva: new mongoose.Types.ObjectId(),
        telefono,
        registradaPor: admin._id,
      },
      {
        reserva: new mongoose.Types.ObjectId(),
        telefono,
        registradaPor: admin._id,
      },
    ]);

    const nueva = await request(app)
      .post("/api/reservas")
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send({
        cancha: canchaId,
        clienteNombre: "Cliente Bloqueado",
        fecha: FECHA,
        horaInicio: "10:00",
        horaFin: "11:00",
      });

    expect(nueva.status).toBe(403);
    expect(nueva.body.error.codigo).toBe("PROHIBIDO");

    const modificar = await request(app)
      .put(`/api/reservas/${existente.body._id}`)
      .set("Authorization", `Bearer ${tokenCliente}`)
      .send({ clienteNombre: "Intento de modificación" });

    expect(modificar.status).toBe(403);
    expect(modificar.body.error.codigo).toBe("PROHIBIDO");
  });

  test("lista reservas filtradas por cancha y fecha", async () => {
    await crearReserva();
    const res = await request(app)
      .get(`/api/reservas?cancha=${canchaId}&fecha=${FECHA}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);

    const disp = await request(app).get(
      `/api/canchas/${canchaId}/disponibilidad?fecha=${FECHA}`
    );
    expect(disp.status).toBe(200);
    expect(disp.body.ocupados).toEqual([
      expect.objectContaining({ horaInicio: "19:00", horaFin: "21:00" }),
    ]);
  });
});
