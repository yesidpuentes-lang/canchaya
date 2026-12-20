const estilos = {
  confirmada: 'bg-emerald-100 text-emerald-800',
  cancelada: 'bg-slate-200 text-slate-600',
};

export default function EstadoReserva({ estado }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${estilos[estado] ?? 'bg-amber-100 text-amber-800'}`}>
      {estado}
    </span>
  );
}
