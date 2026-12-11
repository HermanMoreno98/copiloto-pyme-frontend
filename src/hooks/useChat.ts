import { useCallback, useMemo, useState } from "react";
import { api, ApiError } from "../api/client";
import type { ChatResponse, ResultadoOferta } from "../api/types";

export type RolMensaje = "usuario" | "copiloto" | "sistema" | "error";

export interface Mensaje {
  id: string;
  rol: RolMensaje;
  texto: string;
  respuesta?: ChatResponse;
  traceId?: string | null;
}

let contador = 0;
const nuevoId = () => `m${Date.now()}-${++contador}`;

const MENSAJES_ERROR: Record<string, string> = {
  SIN_CONEXION: "No hay conexión con el sistema. Revisa que el servicio esté encendido e inténtalo otra vez.",
  SERVICIO_IA_NO_DISPONIBLE: "El Copiloto no está disponible en este momento. Inténtalo en unos minutos.",
  GUARDRAIL_NO_DISPONIBLE: "No se pudo verificar la seguridad del mensaje, así que no se envió. Inténtalo en unos minutos.",
  TIEMPO_AGOTADO: "La consulta tardó más de lo esperado. Inténtalo de nuevo.",
  SESION_NO_ENCONTRADA: "La conversación expiró. Empezamos una nueva: vuelve a escribir tu consulta.",
  APROBACION_NO_ENCONTRADA: "Esa solicitud de visto bueno ya no está vigente. Vuelve a pedir la evaluación.",
};

/** Conversación con el Copiloto: sesión, mensajes, visto bueno pendiente (HITL) y propuestas calculadas por cliente. */
export function useChat() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [cargando, setCargando] = useState(false);

  const agregar = (m: Omit<Mensaje, "id">) => setMensajes((prev) => [...prev, { ...m, id: nuevoId() }]);

  const procesar = useCallback((respuesta: ChatResponse) => {
    setSessionId(respuesta.session_id);
    agregar({
      rol: respuesta.estado === "bloqueado" ? "sistema" : "copiloto",
      texto: respuesta.respuesta,
      respuesta,
      traceId: respuesta.trace_id,
    });
  }, []);

  const manejarError = useCallback((error: unknown) => {
    const e = error instanceof ApiError ? error : new ApiError("ERROR", String(error), 0);
    if (e.codigo === "SESION_NO_ENCONTRADA") setSessionId(null);
    agregar({ rol: "error", texto: MENSAJES_ERROR[e.codigo] ?? e.message, traceId: e.traceId });
  }, []);

  const enviar = useCallback(
    async (texto: string) => {
      const limpio = texto.trim();
      if (!limpio || cargando) return;
      agregar({ rol: "usuario", texto: limpio });
      setCargando(true);
      try {
        procesar(await api.chat(limpio, sessionId));
      } catch (error) {
        manejarError(error);
      } finally {
        setCargando(false);
      }
    },
    [cargando, sessionId, procesar, manejarError],
  );

  const resolver = useCallback(
    async (aprobacionId: string, aprobado: boolean, comentario?: string) => {
      if (!sessionId || cargando) return;
      agregar({
        rol: "usuario",
        texto: aprobado ? "Doy mi visto bueno para calcular la oferta." : `No apruebo el cálculo${comentario ? `: ${comentario}` : "."}`,
      });
      setCargando(true);
      try {
        procesar(await api.resolverAprobacion(aprobacionId, sessionId, aprobado, comentario));
      } catch (error) {
        manejarError(error);
      } finally {
        setCargando(false);
      }
    },
    [cargando, sessionId, procesar, manejarError],
  );

  const nuevaConversacion = useCallback(() => {
    if (sessionId) api.cerrarSesion(sessionId).catch(() => undefined);
    setSessionId(null);
    setMensajes([]);
  }, [sessionId]);

  // Solo la última respuesta puede tener un visto bueno vigente.
  const ultima = [...mensajes].reverse().find((m) => m.respuesta)?.respuesta;
  const aprobacionPendiente = !cargando && ultima?.estado === "requiere_aprobacion" ? ultima.aprobacion : null;

  /** Último resultado de calcular_oferta por RUC (la propuesta que se muestra en la ficha del cliente). */
  const propuestas = useMemo(() => {
    const porRuc: Record<string, ResultadoOferta> = {};
    for (const m of mensajes)
      for (const t of m.respuesta?.tools ?? []) if (t.nombre === "calcular_oferta" && t.resultado?.ruc) porRuc[t.resultado.ruc] = t.resultado;
    return porRuc;
  }, [mensajes]);

  return { sessionId, mensajes, cargando, aprobacionPendiente, propuestas, enviar, resolver, nuevaConversacion };
}
