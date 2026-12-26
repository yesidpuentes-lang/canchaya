require('dotenv').config();

const config = require('./src/config');
const { conectar, desconectar } = require('./src/config/db');
const Usuario = require('./src/models/Usuario');
const Cancha = require('./src/models/Cancha');

const CANCHAS = [
  {
    nombre: 'Cancha Sintética La 80',
    deporte: 'futbol5',
    ubicacion: 'Cra. 80 # 45-12, Bogotá',
    precioHora: 90000,
    horaApertura: '06:00',
    horaCierre: '22:00',
    descripcion: 'Grama sintética, iluminación nocturna y parqueadero.',
  },
  {
    nombre: 'Microfútbol El Templo',
    deporte: 'microfutbol',
    ubicacion: 'Cl. 26 Sur # 68-30, Bogotá',
    precioHora: 70000,
    horaApertura: '07:00',
    horaCierre: '23:00',
    descripcion: 'Cancha cubierta con graderías.',
  },
  {
    nombre: 'Polideportivo Kennedy - Baloncesto',
    deporte: 'baloncesto',
    ubicacion: 'Av. 1 de Mayo # 72-10, Bogotá',
    precioHora: 50000,
    horaApertura: '06:00',
    horaCierre: '21:00',
    descripcion: 'Tableros reglamentarios.',
  },
  {
    nombre: 'Arena Voley Suba',
    deporte: 'voleibol',
    ubicacion: 'Cl. 145 # 91-19, Bogotá',
    precioHora: 45000,
    horaApertura: '08:00',
    horaCierre: '20:00',
    descripcion: 'Voleibol en arena, techada.',
  },
  {
    nombre: 'Fútbol 8 Los Andes',
    deporte: 'futbol8',
    ubicacion: 'Cra. 30 # 63-40, Bogotá',
    precioHora: 140000,
    horaApertura: '06:00',
    horaCierre: '22:00',
    descripcion: 'En mantenimiento hasta nuevo aviso.',
    activa: false,
  },
];

async function main() {
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('La carga solo está permitida en development.');
  }

  if (!config.mongodbUri.includes('127.0.0.1') &&
      !config.mongodbUri.includes('localhost')) {
    throw new Error('La conexión no apunta a MongoDB local.');
  }

  await conectar(config.mongodbUri);

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('Faltan las credenciales del administrador.');
  }

  let admin = await Usuario.findOne({ email });

  if (!admin) {
    admin = await Usuario.create({
      nombre: 'Administrador CanchaYa',
      email,
      password,
      rol: 'admin',
    });
    console.log('Administrador creado.');
  } else {
    console.log('El administrador ya existía.');
  }

  let creadas = 0;

  for (const datos of CANCHAS) {
    const existente = await Cancha.findOne({ nombre: datos.nombre });

    if (!existente) {
      await Cancha.create({
        ...datos,
        creadaPor: admin._id,
      });
      creadas++;
    }
  }

  console.log(`Canchas nuevas creadas: ${creadas}`);
  console.log(`Total de canchas: ${await Cancha.countDocuments()}`);
  console.log(`Total de usuarios: ${await Usuario.countDocuments()}`);
  console.log(`Total de reservas: ${await require('./src/models/Reserva').countDocuments()}`);
}

main()
  .catch((error) => {
    console.error('Error:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await desconectar();
  });
