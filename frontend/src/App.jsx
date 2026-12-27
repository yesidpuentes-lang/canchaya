import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import RutaAdmin from "./components/RutaAdmin";
import Catalogo from "./pages/Catalogo";
import DetalleCancha from "./pages/DetalleCancha";
import FormularioCancha from "./pages/FormularioCancha";
import FormularioReserva from "./pages/FormularioReserva";
import Inicio from "./pages/Inicio";
import Login from "./pages/Login";
import NoEncontrado from "./pages/NoEncontrado";
import MisReservas from "./pages/MisReservas";
import HistorialReservas from "./pages/HistorialReservas";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* 1. Inicio / Dashboard */}
        <Route index element={<Inicio />} />
        {/* 2. Catálogo de canchas */}
        <Route path="canchas" element={<Catalogo />} />
        {/* 3. Detalle de cancha con disponibilidad */}
        <Route path="canchas/:id" element={<DetalleCancha />} />
        {/* 4. Formularios de registro / edición */}
        <Route path="reservar" element={<FormularioReserva />} />
        <Route path="reservas/:id/editar" element={<FormularioReserva />} />
        <Route path="mis-reservas" element={<MisReservas />} />
        <Route
          path="admin/reservas"
          element={
            <RutaAdmin>
              <HistorialReservas />
            </RutaAdmin>
          }
        />
        <Route
          path="admin/canchas/nueva"
          element={
            <RutaAdmin>
              <FormularioCancha />
            </RutaAdmin>
          }
        />
        <Route
          path="admin/canchas/:id/editar"
          element={
            <RutaAdmin>
              <FormularioCancha />
            </RutaAdmin>
          }
        />
        {/* 5. Autenticación del administrador */}
        <Route path="login" element={<Login />} />
        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  );
}
