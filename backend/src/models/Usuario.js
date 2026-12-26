const { Schema, model } = require('mongoose');
const bcrypt = require('bcryptjs');

const usuarioSchema = new Schema(
  {
    nombre: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Email no válido.'],
    },
    // Nunca se devuelve en las consultas salvo que se pida con .select('+password').
    password: { type: String, required: true, minlength: 8, select: false },
    rol: { type: String, enum: ['admin'], default: 'admin' },
  },
  { timestamps: true, versionKey: false }
);

usuarioSchema.index({ email: 1 }, { unique: true });

usuarioSchema.pre('save', async function cifrarPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

usuarioSchema.methods.compararPassword = function compararPassword(plano) {
  return bcrypt.compare(plano, this.password);
};

usuarioSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    return ret;
  },
});

module.exports = model('Usuario', usuarioSchema, 'usuarios');
