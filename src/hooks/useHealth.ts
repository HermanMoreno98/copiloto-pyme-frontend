import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import type { HealthResponse } from "../api/types";

/** Estado de las dependencias del backend (readiness). Se refresca cada minuto o a pedido. */
export function useHealth(intervaloMs = 60_000) {
  const [salud, setSalud] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verificando, setVerificando] = useState(false);

  const verificar = useCallback(async () => {
    setVerificando(true);
    try {
      setSalud(await api.salud());
      setError(null);
    } catch (e) {
      setSalud(null);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setVerificando(false);
    }
  }, []);

  useEffect(() => {
    verificar();
    const id = window.setInterval(verificar, intervaloMs);
    return () => window.clearInterval(id);
  }, [verificar, intervaloMs]);

  return { salud, error, verificando, verificar };
}
