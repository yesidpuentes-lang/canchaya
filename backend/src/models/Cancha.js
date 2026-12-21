const { Schema, model } = require('mongoose');
const { REGEX_HORA } = require('../utils/horas');

const DEPORTES = ['futbol5', 'futbol8', 'microfutbol', 'baloncesto', 'voleibol', 'tenis'];

const canchaSchema = new Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre es obligatorio.'],
      trim: true,
      minlength: [3, 'El nombre debe tener al menos 3 caracteres.'],
      maxlength: [80, 'El nombre no puede superar 80 caracteres.'],
    },
    deporte: {
      type: String,
      required: [true, 'El deporte es obligatorio.'],
      enum: { values: DEPORTES, message: 'Deporte no válido: {VALUE}.' },
    },
    ubicacion: {
      type: String,
      required: [true, 'La ubicación es obligatoria.'],
      trim: true,
      maxlength: [150, 'La ubicación no puede superar 150 caracteres.'],
    },
    descripcion: { type: String, trim: true, maxlength: 500, default: '' },
    imagenUrl: { type: String, trim: true, default: '' },
    precioHora: {
      type: Number,
      required: [true, 'El precio por hora es obligatorio.'],
      min: [0, 'El precio por hora no puede ser negativo.'],
    },
    horaApertura: {
      type: String,
      required: true,
      default: '06:00',
      match: [REGEX_HORA, 'horaApertura debe tener formato HH:mm.'],
    },
    horaCierre: {
      type: String,
      required: true,
      default: '22:00',
      match: [REGEX_HORA, 'horaCierre debe tener formato HH:mm.'],
    },
    activa: { type: Boolean, default: true },
    creadaPor: { type: Schema.Types.ObjectId, ref: 'Usuario' },
  },
  { timestamps: true, versionKey: false }
);

// "HH:mm" se compara correctamente como texto.
canchaSchema.pre('validate', function validarHorario() {
  if (this.horaApertura && this.horaCierre && this.horaCierre <= this.horaApertura) {
    this.invalidate('horaCierre', 'horaCierre debe ser posterior a horaApertura.');
  }
});

canchaSchema.index({ nombre: 1 }, { unique: true, collation: { locale: 'es', strength: 2 } });
canchaSchema.index({ deporte: 1, activa: 1 });

module.exports = model('Cancha', canchaSchema, 'canchas');
module.exports.DEPORTES = DEPORTES;
