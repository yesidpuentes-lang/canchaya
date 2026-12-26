/*
 * Datos semilla de CanchaYa: un administrador, cinco canchas y algunas reservas
 * en los próximos días. Útil para desarrollo, la demo del video y las pruebas Postman.
 *
 * Uso:  npm run seed             (agrega lo que falte, no borra nada)
 *       npm run seed -- --reset  (vacía las colecciones y vuelve a cargar)
 *
 * Variables: MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD (ver .env.example).
 */
const config = require("../src/config");
const { conectar, desconectar } = require("../src/config/db");
const Usuario = require("../src/models/Usuario");
const Cancha = require("../src/models/Cancha");
const Reserva = require("../src/models/Reserva");
const { ahoraNegocio, duracionHoras } = require("../src/utils/horas");

const CANCHAS = [
  {
    nombre: "Cancha Sintética La 80",
    deporte: "futbol5",
    ubicacion: "Cra. 80 # 45-12, Bogotá",
    precioHora: 90000,
    horaApertura: "06:00",
    horaCierre: "22:00",
    descripcion: "Grama sintética, iluminación nocturna y parqueadero.",
  },
  {
    nombre: "Microfútbol El Templo",
    deporte: "microfutbol",
    ubicacion: "Cl. 26 Sur # 68-30, Bogotá",
    precioHora: 70000,
    horaApertura: "07:00",
    horaCierre: "23:00",
    descripcion: "Cancha cubierta con graderías.",
  },
  {
    nombre: "Polideportivo Kennedy - Baloncesto",
    deporte: "baloncesto",
    ubicacion: "Av. 1 de Mayo # 72-10, Bogotá",
    precioHora: 50000,
    horaApertura: "06:00",
    horaCierre: "21:00",
    descripcion: "Tableros reglamentarios.",
  },
  {
    nombre: "Arena Voley Suba",
    deporte: "voleibol",
    ubicacion: "Cl. 145 # 91-19, Bogotá",
    precioHora: 45000,
    horaApertura: "08:00",
    horaCierre: "20:00",
    descripcion: "Voleibol en arena, techada.",
  },
  {
    nombre: "Fútbol 8 Los Andes",
    deporte: "futbol8",
    ubicacion: "Cra. 30 # 63-40, Bogotá",
    precioHora: 140000,
    horaApertura: "06:00",
    horaCierre: "22:00",
    descripcion: "En mantenimiento hasta nuevo aviso.",
    activa: false,
  },
];

function sumarDias(fecha, dias) {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

async function main() {
  if (config.entorno === "production") {
    throw new Error("El script seed.js no puede ejecutarse en producción.");
  }
  if (
    !config.mongodbUri.includes("127.0.0.1") &&
    !config.mongodbUri.includes("localhost")
  ) {
    throw new Error("seed.js solo puede ejecutarse contra MongoDB local.");
  }
  await conectar(config.mongodbUri);
  const reset = process.argv.includes("--reset");
  if (reset) {
    await Promise.all([
      Reserva.deleteMany({}),
      Cancha.deleteMany({}),
      Usuario.deleteMany({}),
    ]);
    console.log("Colecciones vaciadas.");
  }

  const email = process.env.ADMIN_EMAIL || "admin@canchaya.co";
  const password = process.env.ADMIN_PASSWORD || "CambiarEsta123";
  let admin = await Usuario.findOne({ email });
  if (!admin) {
    admin = await Usuario.create({
      nombre: "Administrador CanchaYa",
      email,
      password,
      rol: "admin",
    });
    console.log(`Administrador creado: ${email}`);
  }

  const canchas = [];
  for (const datos of CANCHAS) {
    const existente = await Cancha.findOne({ nombre: datos.nombre });
    canchas.push(
      existente || (await Cancha.create({ ...datos, creadaPor: admin._id }))
    );
  }
  console.log(`Canchas disponibles: ${canchas.length}`);

  if ((await Reserva.countDocuments()) === 0) {
    const { fecha: hoy } = ahoraNegocio();
    const [la80, templo, kennedy] = canchas;
    const reservas = [
      {
        cancha: la80,
        clienteNombre: "Andrés Gómez",
        clienteTelefono: "3001234567",
        fecha: sumarDias(hoy, 1),
        horaInicio: "19:00",
        horaFin: "21:00",
      },
      {
        cancha: la80,
        clienteNombre: "Laura Martínez",
        clienteTelefono: "3109876543",
        fecha: sumarDias(hoy, 1),
        horaInicio: "17:00",
        horaFin: "18:00",
      },
      {
        cancha: templo,
        clienteNombre: "Equipo Los Halcones",
        clienteTelefono: "3204567890",
        fecha: sumarDias(hoy, 2),
        horaInicio: "20:00",
        horaFin: "22:00",
      },
      {
        cancha: kennedy,
        clienteNombre: "Camila Rojas",
        clienteTelefono: "3157654321",
        fecha: sumarDias(hoy, 3),
        horaInicio: "08:00",
        horaFin: "09:30",
      },
      {
        cancha: la80,
        clienteNombre: "Pedro Sánchez",
        clienteTelefono: "3012223344",
        fecha: sumarDias(hoy, 2),
        horaInicio: "10:00",
        horaFin: "11:00",
        estado: "cancelada",
      },
    ].map((r) => ({
      ...r,
      cancha: r.cancha._id,
      valorTotal: Math.round(
        r.cancha.precioHora * duracionHoras(r.horaInicio, r.horaFin)
      ),
      estado: r.estado || "confirmada",
    }));
    await Reserva.insertMany(reservas);
    console.log(`Reservas de ejemplo creadas: ${reservas.length}`);
  }

  await desconectar();
  console.log("Semilla completada.");
}

main().catch(async (err) => {
  console.error("Error al cargar la semilla:", err.message);
  await desconectar();
  process.exit(1);
});
