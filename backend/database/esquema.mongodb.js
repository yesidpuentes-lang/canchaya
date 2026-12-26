/*
 * Esquema de la base de datos "canchaya" (MongoDB 7 / Atlas M0).
 *
 * Crea las tres colecciones con validación $jsonSchema en el propio motor y sus índices.
 * Es la "segunda línea de defensa": la API ya valida con express-validator y Mongoose,
 * pero la base de datos rechaza también cualquier documento mal formado.
 *
 * Uso:  mongosh "mongodb+srv://<usuario>@<cluster>/canchaya" --file database/esquema.mongodb.js
 * (La API también crea los índices al arrancar; este script es la referencia formal del esquema.)
 */

const HORA = "^([01][0-9]|2[0-3]):[0-5][0-9]$";
const FECHA = "^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$";

function crearOActualizar(nombre, validador) {
  const existe = db.getCollectionNames().includes(nombre);
  const opciones = {
    validator: { $jsonSchema: validador },
    validationLevel: "strict",
    validationAction: "error",
  };
  if (existe) db.runCommand({ collMod: nombre, ...opciones });
  else db.createCollection(nombre, opciones);
  print(`Colección ${nombre}: ${existe ? "validador actualizado" : "creada"}`);
}

// ── usuarios (administradores) ──────────────────────────────────────────────
crearOActualizar("usuarios", {
  bsonType: "object",
  required: ["nombre", "email", "password", "rol"],
  properties: {
    nombre: { bsonType: "string", maxLength: 80 },
    email: { bsonType: "string", pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$" },
    password: {
      bsonType: "string",
      description: "Hash bcrypt, nunca texto plano",
    },
    rol: { enum: ["admin"] },
    createdAt: { bsonType: "date" },
    updatedAt: { bsonType: "date" },
  },
});
db.usuarios.createIndex({ email: 1 }, { unique: true });

// ── canchas ─────────────────────────────────────────────────────────────────
crearOActualizar("canchas", {
  bsonType: "object",
  required: [
    "nombre",
    "deporte",
    "ubicacion",
    "precioHora",
    "horaApertura",
    "horaCierre",
    "activa",
  ],
  properties: {
    nombre: { bsonType: "string", minLength: 3, maxLength: 80 },
    deporte: {
      enum: [
        "futbol5",
        "futbol8",
        "microfutbol",
        "baloncesto",
        "voleibol",
        "tenis",
      ],
    },
    ubicacion: { bsonType: "string", maxLength: 150 },
    descripcion: { bsonType: "string", maxLength: 500 },
    imagenUrl: { bsonType: "string" },
    precioHora: { bsonType: ["int", "long", "double", "decimal"], minimum: 0 },
    horaApertura: { bsonType: "string", pattern: HORA },
    horaCierre: { bsonType: "string", pattern: HORA },
    activa: { bsonType: "bool" },
    creadaPor: {
      bsonType: "objectId",
      description: "Referencia a usuarios._id",
    },
    createdAt: { bsonType: "date" },
    updatedAt: { bsonType: "date" },
  },
});
db.canchas.createIndex(
  { nombre: 1 },
  { unique: true, collation: { locale: "es", strength: 2 } }
);
db.canchas.createIndex({ deporte: 1, activa: 1 });

// ── reservas (Cancha 1:N Reserva) ────────────────────────────────────────────
crearOActualizar("reservas", {
  bsonType: "object",
  required: [
    "cancha",
    "clienteNombre",
    "clienteTelefono",
    "fecha",
    "horaInicio",
    "horaFin",
    "valorTotal",
    "estado",
  ],
  properties: {
    cancha: { bsonType: "objectId", description: "Referencia a canchas._id" },
    clienteNombre: { bsonType: "string", minLength: 3, maxLength: 80 },
    clienteTelefono: { bsonType: "string", pattern: "^[0-9]{7,10}$" },
    fecha: { bsonType: "string", pattern: FECHA },
    horaInicio: { bsonType: "string", pattern: HORA },
    horaFin: { bsonType: "string", pattern: HORA },
    valorTotal: { bsonType: ["int", "long", "double", "decimal"], minimum: 0 },
    estado: { enum: ["confirmada", "cancelada"] },
    notas: { bsonType: "string", maxLength: 300 },
    createdAt: { bsonType: "date" },
    updatedAt: { bsonType: "date" },
  },
});
db.reservas.createIndex({ cancha: 1, fecha: 1, horaInicio: 1 });
db.reservas.createIndex({ fecha: 1, estado: 1 });

crearOActualizar("codigosotp", {
  bsonType: "object",
  required: ["telefono", "codigoHash", "expiraEn", "eliminarEn"],
  properties: {
    telefono: { bsonType: "string", pattern: "^[0-9]{7,10}$" },
    codigoHash: { bsonType: "string" },
    expiraEn: { bsonType: "date" },
    intentos: { bsonType: ["int", "long", "double"], minimum: 0 },
    verificado: { bsonType: "bool" },
    solicitudes: {
      bsonType: "array",
      items: { bsonType: "date" },
    },
    eliminarEn: { bsonType: "date" },
    createdAt: { bsonType: "date" },
    updatedAt: { bsonType: "date" },
  },
});
db.codigosotp.createIndex({ telefono: 1 }, { unique: true });
db.codigosotp.createIndex({ eliminarEn: 1 }, { expireAfterSeconds: 0 });

crearOActualizar("inasistencias", {
  bsonType: "object",
  required: ["reserva", "telefono", "registradaPor"],
  properties: {
    reserva: { bsonType: "objectId" },
    telefono: { bsonType: "string", pattern: "^[0-9]{7,10}$" },
    registradaPor: { bsonType: "objectId" },
    createdAt: { bsonType: "date" },
    updatedAt: { bsonType: "date" },
  },
});
db.inasistencias.createIndex({ telefono: 1, createdAt: -1 });
db.inasistencias.createIndex({ reserva: 1 }, { unique: true });

print("Esquema de canchaya listo.");
