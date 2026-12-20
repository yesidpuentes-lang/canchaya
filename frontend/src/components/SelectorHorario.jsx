import { bloquesDelDia } from '../utils/formato';

/**
 * Muestra los bloques de una hora del día. Los ocupados aparecen bloqueados.
 * Si se pasa onSeleccionar, los bloques libres son botones para elegir la hora de inicio.
 */
export default function SelectorHorario({ cancha, ocupados, seleccion, onSeleccionar }) {
  const bloques = bloquesDelDia(cancha?.horaApertura, cancha?.horaCierre, ocupados);
  if (bloques.length === 0) return <p className="text-sm text-slate-500">La cancha no tiene horario configurado.</p>;

  return (
    <div>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6" aria-label="Horarios del día">
        {bloques.map((b) => {
          const elegido = seleccion && b.horaInicio >= seleccion.horaInicio && b.horaFin <= seleccion.horaFin;
          const base = 'w-full rounded-lg border px-2 py-2 text-center text-xs font-medium sm:text-sm';
          const estilo = b.ocupado
            ? 'cursor-not-allowed border-red-200 bg-red-50 text-red-400 line-through'
            : elegido
              ? 'border-emerald-700 bg-emerald-700 text-white'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800';
          return (
            <li key={b.horaInicio}>
              {onSeleccionar && !b.ocupado ? (
                <button type="button" className={`${base} ${estilo} hover:border-emerald-600`} onClick={() => onSeleccionar(b)} aria-pressed={Boolean(elegido)}>
                  {b.horaInicio}
                </button>
              ) : (
                <span className={`${base} ${estilo} block`} title={b.ocupado ? 'Ocupado' : 'Libre'}>
                  {b.horaInicio}
                  <span className="sr-only">{b.ocupado ? ' ocupado' : ' libre'}</span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded border border-emerald-200 bg-emerald-50" /> Libre</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded border border-red-200 bg-red-50" /> Ocupado</span>
        {onSeleccionar && <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald-700" /> Tu selección</span>}
      </div>
    </div>
  );
}
