import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Ejecuta una función asíncrona al montar el componente (y cuando cambian sus dependencias)
 * y expone { datos, cargando, error, recargar }.
 */
export function useApi(funcion, dependencias = []) {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: null });
  const funcionRef = useRef(funcion);
  useEffect(() => {
    funcionRef.current = funcion;
  });
  const clave = JSON.stringify(dependencias);

  const cargar = useCallback(() => {
    let activo = true;
    setEstado((previo) => ({ ...previo, cargando: true, error: null }));
    funcionRef.current()
      .then((datos) => activo && setEstado({ datos, cargando: false, error: null }))
      .catch((error) => activo && setEstado({ datos: null, cargando: false, error }));
    return () => {
      activo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  useEffect(() => cargar(), [cargar]);

  return { ...estado, recargar: cargar };
}
