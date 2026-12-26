const { Schema, model } = require("mongoose");

const codigoOTPSchema = new Schema(
  {
    telefono: {
      type: String,
      required: true,
      match: /^\d{7,10}$/,
      unique: true,
    },
    codigoHash: {
      type: String,
      required: true,
    },
    expiraEn: {
      type: Date,
      required: true,
    },
    intentos: {
      type: Number,
      default: 0,
      min: 0,
    },
    verificado: {
      type: Boolean,
      default: false,
    },
    solicitudes: {
      type: [Date],
      default: [],
    },
    eliminarEn: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true, optimisticConcurrency: true }
);

// MongoDB elimina el documento cuando alcanza eliminarEn.
codigoOTPSchema.index({ eliminarEn: 1 }, { expireAfterSeconds: 0 });

module.exports = model("CodigoOTP", codigoOTPSchema, "codigosotp");
