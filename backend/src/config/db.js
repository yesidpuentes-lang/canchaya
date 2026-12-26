const mongoose = require("mongoose");
require("../models/CodigoOTP");

async function conectar(uri) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  // Crea los índices declarados en los esquemas (únicos y de consulta).
  await Promise.all(
    Object.values(mongoose.models).map((m) => m.createIndexes())
  );
  return mongoose.connection;
}

function desconectar() {
  return mongoose.disconnect();
}

module.exports = { conectar, desconectar };
