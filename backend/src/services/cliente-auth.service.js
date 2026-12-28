const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const config = require("../config");
const CodigoOTP = require("../models/CodigoOTP");
const ApiError = require("../utils/ApiError");
const inasistenciasService = require("./inasistencias.service");

function generarCodigo() {
  return crypto.randomInt(100000, 1000000).toString();
}

function calcularExpiracion() {
  return new Date(Date.now() + config.otpExpiraMinutos * 60 * 1000);
}

function calcularEliminacion() {
  return new Date(Date.now() + 60 * 60 * 1000);
}

async function validarBloqueo(telefono) {
  const bloqueo = await inasistenciasService.obtenerBloqueo(telefono);

  if (bloqueo) {
    throw ApiError.prohibido(
      `Su número está bloqueado por inasistencias hasta ${bloqueo.bloqueadoHasta.toLocaleString(
        "es-CO"
      )}.`
    );
  }
}

async function solicitarCodigo(telefono) {
  await validarBloqueo(telefono);
  const ahora = new Date();
  const codigo = generarCodigo();
  const codigoHash = await bcrypt.hash(codigo, 10);

  let guardado = false;

  for (let intento = 0; intento < 3; intento += 1) {
    let registro = await CodigoOTP.findOne({ telefono });

    if (!registro) {
      registro = new CodigoOTP({
        telefono,
        codigoHash,
        expiraEn: calcularExpiracion(),
        intentos: 0,
        verificado: false,
        solicitudes: [ahora],
        eliminarEn: calcularEliminacion(),
      });

      try {
        await registro.save();
        guardado = true;
        break;
      } catch (error) {
        if (error.name === "VersionError") {
          continue;
        }

        if (error.code === 11000 && intento < 2) {
          continue;
        }

        throw error;
      }
    }

    const solicitudesRecientes = registro.solicitudes.filter(
      (fecha) => ahora - fecha < 60 * 60 * 1000
    );

    if (solicitudesRecientes.length >= config.otpMaxSolicitudesHora) {
      throw ApiError.demasiadasSolicitudes(
        "Ha superado el máximo de solicitudes de códigos. Intente más tarde."
      );
    }

    const ultimaSolicitud = solicitudesRecientes.at(-1);

    if (
      ultimaSolicitud &&
      ahora - ultimaSolicitud < config.otpEsperaSegundos * 1000
    ) {
      throw ApiError.demasiadasSolicitudes(
        "Espere antes de solicitar otro código."
      );
    }

    registro.codigoHash = codigoHash;
    registro.expiraEn = calcularExpiracion();
    registro.intentos = 0;
    registro.verificado = false;
    registro.solicitudes = [...solicitudesRecientes, ahora];
    registro.eliminarEn = calcularEliminacion();

    try {
      await registro.save();
      guardado = true;
      break;
    } catch (error) {
      if (error.name === "VersionError" && intento < 2) {
        continue;
      }

      throw error;
    }
  }

  if (!guardado) {
    throw ApiError.conflicto(
      "CONFLICTO_CONCURRENCIA",
      "No fue posible generar el código. Intente nuevamente."
    );
  }

  const respuesta = {
    mensaje: "Código generado. Verifique su teléfono para continuar.",
  };

  /*
 if (config.entorno !== "production") {
    respuesta.codigoDemo = codigo;
  }
*/

  if (config.otpModoDemo) {
    respuesta.codigoDemo = codigo;
  }

  return respuesta;
}

async function verificarCodigo(telefono, codigo) {
  await validarBloqueo(telefono);
  const ahora = new Date();

  const registro = await CodigoOTP.findOneAndUpdate(
    {
      telefono,
      verificado: false,
      expiraEn: { $gt: ahora },
      intentos: { $lt: config.otpMaxIntentos },
    },
    {
      $inc: {
        intentos: 1,
        __v: 1,
      },
    },
    {
      returnDocument: "after",
    }
  );

  if (!registro) {
    const actual = await CodigoOTP.findOne({ telefono });

    if (!actual || actual.verificado) {
      throw ApiError.noAutenticado("Código inválido o no solicitado.");
    }

    if (actual.expiraEn <= ahora) {
      throw ApiError.noAutenticado("El código expiró. Solicite uno nuevo.");
    }

    if (actual.intentos >= config.otpMaxIntentos) {
      throw ApiError.demasiadasSolicitudes(
        "Superó el máximo de intentos. Solicite un nuevo código."
      );
    }

    throw ApiError.noAutenticado("Código inválido o no solicitado.");
  }

  const coincide = await bcrypt.compare(codigo, registro.codigoHash);

  if (!coincide) {
    throw ApiError.noAutenticado("El código ingresado es incorrecto.");
  }

  const verificado = await CodigoOTP.findOneAndUpdate(
    {
      _id: registro._id,
      telefono,
      codigoHash: registro.codigoHash,
      verificado: false,
      expiraEn: { $gt: new Date() },
    },
    {
      $set: { verificado: true },
      $inc: { __v: 1 },
    },
    {
      returnDocument: "after",
    }
  );

  if (!verificado) {
    throw ApiError.noAutenticado(
      "El código ya fue utilizado o reemplazado. Solicite uno nuevo."
    );
  }

  const token = jwt.sign(
    {
      sub: telefono,
      telefono,
      rol: "cliente",
      tipoToken: "cliente",
    },
    config.jwtSecret,
    { expiresIn: config.jwtClienteExpiraEn }
  );

  return {
    token,
    tipo: "Bearer",
    expiraEn: config.jwtClienteExpiraEn,
    cliente: { telefono },
  };
}

module.exports = {
  solicitarCodigo,
  verificarCodigo,
};
