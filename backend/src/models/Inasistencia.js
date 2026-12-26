const { Schema, model } = require("mongoose");

const inasistenciaSchema = new Schema(
  {
    reserva: {
      type: Schema.Types.ObjectId,
      ref: "Reserva",
      required: true,
    },
    telefono: {
      type: String,
      required: true,
      match: /^\d{7,10}$/,
    },
    registradaPor: {
      type: Schema.Types.ObjectId,
      ref: "Usuario",
      required: true,
    },
  },
  { timestamps: true, versionKey: false }
);

inasistenciaSchema.index({ telefono: 1, createdAt: -1 });
inasistenciaSchema.index({ reserva: 1 }, { unique: true });

module.exports = model("Inasistencia", inasistenciaSchema, "inasistencias");
