import type { ChatResponse, ClienteRequest, ClienteResumen, ErrorApi, FacturaCargada, HealthResponse } from "./types";

const BASE_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

/** Error de la API con el código estable del backend (ENTRADA_INVALIDA, SERVICIO_IA_NO_DISPONIBLE, ...). */
export class ApiError extends Error {
  constructor(
    public readonly codigo: string,
    mensaje: string,
    public readonly status: number,
    public readonly traceId: string | null = null,
  ) {
    super(mensaje);
  }
}

async function solicitar<T>(ruta: string, init?: RequestInit): Promise<T> {
  let respuesta: Response;
  try {
    // Con FormData el navegador define el Content-Type (multipart con su boundary).
    const esFormulario = init?.body instanceof FormData;
    respuesta = await fetch(`${BASE_URL}${ruta}`, {
      ...init,
      headers: esFormulario ? init?.headers : { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError("SIN_CONEXION", "No se pudo conectar con el backend. ¿Está levantado en " + BASE_URL + "?", 0);
  }
  if (respuesta.status === 204) return undefined as T;
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const error = (cuerpo as ErrorApi | null)?.error;
    throw new ApiError(
      error?.codigo ?? "ERROR_HTTP",
      error?.mensaje ?? `Error HTTP ${respuesta.status}`,
      respuesta.status,
      error?.trace_id ?? null,
    );
  }
  return cuerpo as T;
}

export const api = {
  chat: (mensaje: string, sessionId: string | null) =>
    solicitar<ChatResponse>("/api/v1/chat", {
      method: "POST",
      body: JSON.stringify({ mensaje, session_id: sessionId }),
    }),

  resolverAprobacion: (aprobacionId: string, sessionId: string, aprobado: boolean, comentario?: string) =>
    solicitar<ChatResponse>(`/api/v1/aprobaciones/${encodeURIComponent(aprobacionId)}`, {
      method: "POST",
      body: JSON.stringify({ session_id: sessionId, aprobado, comentario: comentario || null }),
    }),

  cerrarSesion: (sessionId: string) => solicitar<void>(`/api/v1/sesiones/${sessionId}`, { method: "DELETE" }),

  salud: () => solicitar<HealthResponse>("/health/ready"),

  listarClientes: () => solicitar<ClienteResumen[]>("/api/v1/clientes"),

  registrarCliente: (cliente: ClienteRequest) =>
    solicitar<ClienteResumen>("/api/v1/clientes", { method: "POST", body: JSON.stringify(cliente) }),

  listarFacturas: (ruc: string) => solicitar<FacturaCargada[]>(`/api/v1/clientes/${ruc}/facturas`),

  cargarFactura: (ruc: string, archivo: File) => {
    const formulario = new FormData();
    formulario.append("archivo", archivo);
    return solicitar<FacturaCargada>(`/api/v1/clientes/${ruc}/facturas`, { method: "POST", body: formulario });
  },
};
