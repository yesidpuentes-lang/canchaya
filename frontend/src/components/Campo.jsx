import { useId } from 'react';

/** Envuelve un input/select con su etiqueta, texto de ayuda y mensaje de error accesible. */
export default function Campo({ etiqueta, error, ayuda, children, className = '' }) {
  const id = useId();
  const idMensaje = `${id}-mensaje`;
  const control = children({
    id,
    'aria-invalid': Boolean(error),
    'aria-describedby': error || ayuda ? idMensaje : undefined,
    className: `campo ${error ? 'campo-error' : ''}`,
  });
  return (
    <div className={className}>
      <label htmlFor={id} className="etiqueta">
        {etiqueta}
      </label>
      {control}
      {error ? (
        <p id={idMensaje} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      ) : (
        ayuda && (
          <p id={idMensaje} className="mt-1 text-xs text-slate-500">
            {ayuda}
          </p>
        )
      )}
    </div>
  );
}
