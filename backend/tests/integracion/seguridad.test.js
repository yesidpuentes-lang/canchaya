/**
 * Pruebas de integración de seguridad de entradas y protocolo HTTP:
 * cabeceras, CORS, JSON mal formado, rutas inexistentes, inyección NoSQL y tokens alterados.
 */
const request = require('supertest');
const jwt = require('jsonwebtoken');
const crearApp = require('../../src/app');
const config = require('../../src/config');
const Usuario = require('../../src/models/Usuario');
const { conectarBdPruebas, limpiarBd, cerrarBdPruebas } = require('../helpers');

const app = crearApp();
const ADMIN = { email: 'admin@test.co', password: 'ClaveSegura123' };
const CANCHA = {
  nombre: 'Cancha Segura',
  deporte: 'baloncesto',
  ubicacion: 'Calle 9 # 8-7',
  precioHora: 50000,
  horaApertura: '06:00',
  horaCierre: '22:00',
};

beforeAll(async () => {
  await conectarBdPruebas();
});

beforeEach(async () => {
  await limpiarBd();
  await Usuario.create({ nombre: 'Admin', ...ADMIN });
});

afterAll(async () => {
  await cerrarBdPruebas();
});

describe('Cabeceras HTTP y CORS', () => {
  test('envía cabeceras de seguridad (helmet) y oculta X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeDefined();
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  test('el preflight CORS de un origen permitido responde con Access-Control-Allow-Origin', async () => {
    const res = await request(app)
      .options('/api/reservas')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-methods']).toContain('PATCH');
  });

  test('un origen que no está en la lista blanca recibe 403 CORS_NO_PERMITIDO', async () => {
    const res = await request(app).get('/api/canchas').set('Origin', 'https://sitio-malicioso.com');
    expect(res.status).toBe(403);
    expect(res.body.error.codigo).toBe('CORS_NO_PERMITIDO');
  });
});

describe('Validación y seguridad de entradas', () => {
  test('una ruta inexistente responde 404 RUTA_NO_ENCONTRADA en formato JSON', async () => {
    const res = await request(app).get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body.error.codigo).toBe('RUTA_NO_ENCONTRADA');
  });

  test('un cuerpo JSON mal formado responde 400 JSON_INVALIDO', async () => {
    const res = await request(app)
      .post('/api/reservas')
      .set('Content-Type', 'application/json')
      .send('{"clienteNombre": "sin cerrar"');
    expect(res.status).toBe(400);
    expect(res.body.error.codigo).toBe('JSON_INVALIDO');
  });

  test('un intento de inyección NoSQL en el login se rechaza con 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
    expect(res.body).not.toHaveProperty('token');
    const campos = res.body.error.detalles.map((d) => d.campo);
    expect(campos).toEqual(expect.arrayContaining(['email', 'password']));
  });

  test('un token con la firma alterada no permite crear canchas (401)', async () => {
    const login = await request(app).post('/api/auth/login').send(ADMIN);
    const [cabecera, carga] = login.body.token.split('.');
    const falso = `${cabecera}.${carga}.firma-falsa`;
    const res = await request(app).post('/api/canchas').set('Authorization', `Bearer ${falso}`).send(CANCHA);
    expect(res.status).toBe(401);
  });

  test('un usuario autenticado sin rol admin recibe 403 al crear una cancha', async () => {
    const tokenCliente = jwt.sign({ sub: 'x', email: 'c@test.co', rol: 'cliente' }, config.jwtSecret);
    const res = await request(app).post('/api/canchas').set('Authorization', `Bearer ${tokenCliente}`).send(CANCHA);
    expect(res.status).toBe(403);
    expect(res.body.error.codigo).toBe('PROHIBIDO');
  });

  test('GET /api/auth/perfil devuelve el administrador sin exponer la contraseña', async () => {
    const login = await request(app).post('/api/auth/login').send(ADMIN);
    const res = await request(app).get('/api/auth/perfil').set('Authorization', `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toMatch(/password|\$2[aby]\$/);
  });
});
