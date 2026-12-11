import { useEffect, useState } from "react";

/** Preferencia de interfaz guardada en el navegador (si el almacenamiento no está disponible, solo dura la sesión). */
export function usePreferencia<T>(clave: string, inicial: T) {
  const [valor, setValor] = useState<T>(() => {
    try {
      const guardado = window.localStorage.getItem(clave);
      return guardado == null ? inicial : (JSON.parse(guardado) as T);
    } catch {
      return inicial;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(clave, JSON.stringify(valor));
    } catch {
      /* almacenamiento no disponible: se ignora */
    }
  }, [clave, valor]);

  return [valor, setValor] as const;
}
