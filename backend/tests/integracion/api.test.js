const request = require('supertest');
const crearApp = require('../../src/app');
const Usuario = require('../../src/models/Usuario');
const { conectarBdPruebas, limpiarBd, cerrarBdPruebas, enDias } = require('../helpers');

const app = crearApp();
const ADMIN = { email: 'admin@test.co', password: 'ClaveSegura123' };
const CANCHA = {
  nombre: 'Cancha de Pruebas',
  deporte: 'futbol5',
  ubicacion: 'Calle 1 # 2-3',
  precioHora: 80000,
  horaApertura: '06:00',
  horaCierre: '22:00',
};
const FECHA = enDias(5);

let token;
let canchaId;

function reserva(extra = {}) {
  return {
    cancha: canchaId,
    clienteNombre: 'Cliente Prueba',
    clienteTelefono: '3001234567',
    fecha: FECHA,
    horaInicio: '19:00',
    horaFin: '21:00',
    ...extra,
  };
}

beforeAll(async () => {
  await conectarBdPruebas();
});

beforeEach(async () => {
  await limpiarBd();
  await Usuario.create({ nombre: 'Admin', ...ADMIN });
  const login = await request(app).post('/api/auth/login').send(ADMIN);
  token = login.body.token;
  const cancha = await request(app).post('/api/canchas').set('Authorization', `Bearer ${token}`).send(CANCHA);
  canchaId = cancha.body._id;
});

afterAll(async () => {
  await cerrarBdPruebas();
});

describe('Sistema y autenticación', () => {
  test('GET /api/health responde 200 con la base de datos conectada', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ estado: 'ok', baseDeDatos: 'conectada' });
  });

  test('POST /api/auth/login con credenciales válidas devuelve un JWT', async () => {
    const res = await request(app).post('/api/auth/login').send(ADMIN);
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.usuario).not.toHaveProperty('password');
  });

  test('POST /api/auth/login con contraseña incorrecta responde 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ ...ADMIN, password: 'otra' });
    expect(res.status).toBe(401);
    expect(res.body.error.codigo).toBe('CREDENCIALES_INVALIDAS');
  });

  test('crear una cancha sin token responde 401', async () => {
    const res = await request(app).post('/api/canchas').send({ ...CANCHA, nombre: 'Otra' });
    expect(res.status).toBe(401);
  });
});

describe('CRUD de canchas', () => {
  test('lista, obtiene y actualiza una cancha', async () => {
    const lista = await request(app).get('/api/canchas?deporte=futbol5&activa=true');
    expect(lista.status).toBe(200);
    expect(lista.body).toHaveLength(1);

    const detalle = await request(app).get(`/api/canchas/${canchaId}`);
    expect(detalle.status).toBe(200);
    expect(detalle.body.nombre).toBe(CANCHA.nombre);

    const act = await request(app)
      .put(`/api/canchas/${canchaId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ precioHora: 100000 });
    expect(act.status).toBe(200);
    expect(act.body.precioHora).toBe(100000);
  });

  test('datos inválidos responden 400 con el detalle por campo', async () => {
    const res = await request(app)
      .post('/api/canchas')
      .set('Authorization', `Bearer ${token}`)
      .send({ nombre: 'X', deporte: 'golf', precioHora: -5 });
    expect(res.status).toBe(400);
    const campos = res.body.error.detalles.map((d) => d.campo);
    expect(campos).toEqual(expect.arrayContaining(['nombre', 'deporte', 'ubicacion', 'precioHora']));
  });

  test('un nombre de cancha repetido responde 409', async () => {
    const res = await request(app)
      .post('/api/canchas')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...CANCHA, nombre: 'cancha de pruebas' });
    expect(res.status).toBe(409);
    expect(res.body.error.codigo).toBe('DUPLICADO');
  });

  test('una cancha inexistente responde 404 y un id mal formado 400', async () => {
    expect((await request(app).get('/api/canchas/66a1f0c2e4b0a1b2c3d4e5f6')).status).toBe(404);
    expect((await request(app).get('/api/canchas/123')).status).toBe(400);
  });

  test('no se elimina una cancha con reservas pendientes (409); sin ellas responde 204', async () => {
    const r = await request(app).post('/api/reservas').send(reserva());
    const conReserva = await request(app).delete(`/api/canchas/${canchaId}`).set('Authorization', `Bearer ${token}`);
    expect(conReserva.status).toBe(409);

    await request(app)
      .patch(`/api/reservas/${r.body._id}/cancelar`)
      .set('Authorization', `Bearer ${token}`);
    const sinReserva = await request(app).delete(`/api/canchas/${canchaId}`).set('Authorization', `Bearer ${token}`);
    expect(sinReserva.status).toBe(204);
  });
});

describe('CRUD de reservas y regla de horarios', () => {
  test('crea una reserva (201) y calcula el valor total', async () => {
    const res = await request(app).post('/api/reservas').send(reserva());
    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/reservas/${res.body._id}`);
    expect(res.body.valorTotal).toBe(160000);
    expect(res.body.estado).toBe('confirmada');
    expect(res.body.cancha.nombre).toBe(CANCHA.nombre);
  });

  test('una reserva que se cruza con otra confirmada responde 409', async () => {
    await request(app).post('/api/reservas').send(reserva());
    const cruce = await request(app).post('/api/reservas').send(reserva({ horaInicio: '20:00', horaFin: '22:00' }));
    expect(cruce.status).toBe(409);
    expect(cruce.body.error.codigo).toBe('HORARIO_OCUPADO');

    // Un horario contiguo (21:00-22:00) sí está permitido.
    const contigua = await request(app).post('/api/reservas').send(reserva({ horaInicio: '21:00', horaFin: '22:00' }));
    expect(contigua.status).toBe(201);
  });

  test('cancelar una reserva libera el horario', async () => {
    const r = await request(app).post('/api/reservas').send(reserva());
    const cancelada = await request(app)
      .patch(`/api/reservas/${r.body._id}/cancelar`)
      .set('Authorization', `Bearer ${token}`);
    expect(cancelada.status).toBe(200);
    expect(cancelada.body.estado).toBe('cancelada');

    const nueva = await request(app).post('/api/reservas').send(reserva());
    expect(nueva.status).toBe(201);
  });

  test('rechaza horarios inválidos, fuera de atención o en el pasado (400)', async () => {
    const casos = [
      [reserva({ horaInicio: '21:00', horaFin: '20:00' }), 'HORARIO_INVALIDO'],
      [reserva({ horaInicio: '21:00', horaFin: '23:00' }), 'FUERA_DE_HORARIO'],
      [reserva({ fecha: '2020-01-01' }), 'FECHA_PASADA'],
      [reserva({ clienteTelefono: 'abc' }), 'DATOS_INVALIDOS'],
    ];
    for (const [cuerpo, codigo] of casos) {
      const res = await request(app).post('/api/reservas').send(cuerpo);
      expect(res.status).toBe(400);
      expect(res.body.error.codigo).toBe(codigo);
    }
  });

  test('modificar una reserva revalida la disponibilidad y recalcula el valor', async () => {
    const a = await request(app).post('/api/reservas').send(reserva());
    const b = await request(app).post('/api/reservas').send(reserva({ horaInicio: '08:00', horaFin: '09:00' }));

    const choque = await request(app)
      .put(`/api/reservas/${b.body._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ horaInicio: '20:00', horaFin: '21:00' });
    expect(choque.status).toBe(409);

    const ok = await request(app)
      .put(`/api/reservas/${b.body._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ horaInicio: '08:00', horaFin: '09:30' });
    expect(ok.status).toBe(200);
    expect(ok.body.valorTotal).toBe(120000);

    // Cambiar solo el nombre de la propia reserva no choca consigo misma.
    const mismo = await request(app)
      .put(`/api/reservas/${a.body._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ clienteNombre: 'Nuevo Nombre' });
    expect(mismo.status).toBe(200);
  });

  test('eliminar una reserva exige administrador y luego responde 404', async () => {
    const r = await request(app).post('/api/reservas').send(reserva());
    expect((await request(app).delete(`/api/reservas/${r.body._id}`)).status).toBe(401);

    const borrar = await request(app).delete(`/api/reservas/${r.body._id}`).set('Authorization', `Bearer ${token}`);
    expect(borrar.status).toBe(204);
    const consulta = await request(app)
      .get(`/api/reservas/${r.body._id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(consulta.status).toBe(404);
  });

  test('lista reservas filtradas por cancha y fecha', async () => {
    await request(app).post('/api/reservas').send(reserva());
    const res = await request(app)
      .get(`/api/reservas?cancha=${canchaId}&fecha=${FECHA}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);

    const disp = await request(app).get(`/api/canchas/${canchaId}/disponibilidad?fecha=${FECHA}`);
    expect(disp.status).toBe(200);
    expect(disp.body.ocupados).toEqual([expect.objectContaining({ horaInicio: '19:00', horaFin: '21:00' })]);
  });
});
