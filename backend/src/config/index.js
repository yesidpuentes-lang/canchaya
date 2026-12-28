require("dotenv").config({ quiet: true });

const entorno = process.env.NODE_ENV || "development";

const config = {
  entorno,
  puerto: Number(process.env.PORT) || 8080,
  mongodbUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/canchaya",
  jwtSecret:
    process.env.JWT_SECRET ||
    (entorno === "production" ? undefined : "secreto-solo-para-desarrollo"),
  jwtExpiraEn: process.env.JWT_EXPIRES_IN || "8h",
  // Configuración de verificación OTP para clientes.
  otpExpiraMinutos: Number(process.env.OTP_EXPIRA_MINUTOS) || 5,
  otpMaxIntentos: Number(process.env.OTP_MAX_INTENTOS) || 5,
  otpEsperaSegundos: Number(process.env.OTP_ESPERA_SEGUNDOS) || 60,
  otpMaxSolicitudesHora: Number(process.env.OTP_MAX_SOLICITUDES_HORA) || 5,
  otpModoDemo: process.env.OTP_MODO_DEMO === "true",
  jwtClienteExpiraEn: process.env.JWT_CLIENTE_EXPIRA_EN || "30m",
  // Lista de orígenes permitidos separados por coma. Ej: https://canchaya.web.app,http://localhost:5173
  corsOrigenes: (process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  zonaHoraria: process.env.TZ_NEGOCIO || "America/Bogota",
};

if (!config.jwtSecret) {
  throw new Error(
    "Falta la variable de entorno JWT_SECRET (obligatoria en producción)."
  );
}

module.exports = config;
