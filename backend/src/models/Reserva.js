const { Schema, model } = require('mongoose');
const { REGEX_HORA, REGEX_FECHA } = require('../utils/horas');

const ESTADOS = ['confirmada', 'cancelada'];

const reservaSchema = new Schema(
  {
    cancha: {
      type: Schema.Types.ObjectId,
      ref: 'Cancha',
      required: [true, 'La cancha es obligatoria.'],
    },
    clienteNombre: {
      type: String,
      required: [true, 'El nombre del cliente es obligatorio.'],
      trim: true,
      minlength: 3,
      maxlength: 80,
    },
    clienteTelefono: {
      type: String,
      required: [true, 'El teléfono del cliente es obligatorio.'],
      match: [/^\d{7,10}$/, 'El teléfono debe tener entre 7 y 10 dígitos.'],
    },
    fecha: {
      type: String,
      required: [true, 'La fecha es obligatoria.'],
      match: [REGEX_FECHA, 'La fecha debe tener formato AAAA-MM-DD.'],
    },
    horaInicio: { type: String, required: true, match: [REGEX_HORA, 'horaInicio debe tener formato HH:mm.'] },
    horaFin: { type: String, required: true, match: [REGEX_HORA, 'horaFin debe tener formato HH:mm.'] },
    valorTotal: { type: Number, min: 0, required: true },
    estado: { type: String, enum: ESTADOS, default: 'confirmada' },
    notas: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true, versionKey: false }
);

// Acelera la búsqueda de cruces y la agenda por fecha (RNF-09).
reservaSchema.index({ cancha: 1, fecha: 1, horaInicio: 1 });
reservaSchema.index({ fecha: 1, estado: 1 });

module.exports = model('Reserva', reservaSchema, 'reservas');
module.exports.ESTADOS = ESTADOS;
