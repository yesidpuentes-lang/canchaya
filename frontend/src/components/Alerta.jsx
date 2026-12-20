const estilos = {
  error: 'border-red-200 bg-red-50 text-red-800',
  exito: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  info: 'border-sky-200 bg-sky-50 text-sky-800',
  aviso: 'border-amber-200 bg-amber-50 text-amber-800',
};

export default function Alerta({ tipo = 'info', titulo, children, onCerrar }) {
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${estilos[tipo]}`}>
      <div className="flex-1">
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children && <div className={titulo ? 'mt-1' : ''}>{children}</div>}
      </div>
      {onCerrar && (
        <button type="button" onClick={onCerrar} className="font-bold opacity-60 hover:opacity-100" aria-label="Cerrar aviso">
          ×
        </button>
      )}
    </div>
  );
}

/** Muestra un ApiError con su mensaje y, si los hay, los detalles de validación del servidor. */
export function AlertaError({ error, onReintentar }) {
  if (!error) return null;
  const detalles = Array.isArray(error.detalles) ? error.detalles : [];
  return (
    <Alerta tipo="error" titulo={error.estado ? `Error ${error.estado}` : 'Error'}>
      <p>{error.message}</p>
      {detalles.length > 0 && (
        <ul className="mt-1 list-inside list-disc">
          {detalles.map((d, i) => (
            <li key={i}>{typeof d === 'string' ? d : d.mensaje || d.msg || JSON.stringify(d)}</li>
          ))}
        </ul>
      )}
      {onReintentar && (
        <button type="button" onClick={onReintentar} className="mt-2 font-semibold underline">
          Reintentar
        </button>
      )}
    </Alerta>
  );
}
