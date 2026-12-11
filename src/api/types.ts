// Contrato de la API del backend (app/schemas/chat.py y app/schemas/health.py).

export type EstadoRespuesta = "ok" | "requiere_aprobacion" | "bloqueado";

export interface Cita {
  fuente: string;
  seccion: string;
  pagina: number | null;
  extracto: string;
  texto: string;
  puntaje: number;
}

export interface LlamadaTool {
  nombre: string;
  argumentos: Record<string, unknown>;
  estado: string;
  duracion_ms: number | null;
  resultado: ResultadoOferta | null;
}

/** Resultado estructurado de la Tool calcular_oferta (app/domain/reglas.py). */
export interface ResultadoOferta {
  estado: "CALCULADO" | "NO_CUMPLE_REQUISITOS" | "REQUIERE_CONFIRMACION" | "FALTA_TIPO_CAMBIO";
  ruc: string;
  error?: string;
  mensaje?: string;
  requisitos_incumplidos?: string[];
  razon_social?: string;
  fecha_evaluacion?: string;
  plazo_meses?: number;
  facturas_usadas?: string[];
  tipo_cambio_usd?: number | null;
  paso_1_ims?: number;
  paso_2_concentracion?: string;
  paso_2_ims_ajustado?: number;
  paso_3_flujo_disponible?: number;
  margen_sector?: number;
  paso_4_cuota_maxima?: number;
  cuotas_vigentes?: number;
  paso_5_monto_maximo?: number;
  factor_plazo?: number;
  oferta_vigente?: number;
  mejora?: string;
  tope_cpp_aplicado?: boolean;
  decision?: string;
}

export interface Aprobacion {
  id: string;
  tool: string;
  argumentos: Record<string, unknown>;
  detalle: string[];
}

export interface Guardrail {
  motivo: "ataque_prompt" | "blocklist" | "contenido_danino" | "filtro_modelo";
  mensaje: string;
  detalle: Record<string, unknown>;
}

export interface Metricas {
  latencia_ms: number;
  tokens_entrada: number | null;
  tokens_salida: number | null;
  tokens_total: number | null;
  costo_estimado_usd: number | null;
}

export interface ChatResponse {
  session_id: string;
  estado: EstadoRespuesta;
  etiqueta: string | null;
  respuesta: string;
  citas: Cita[];
  tools: LlamadaTool[];
  aprobacion: Aprobacion | null;
  guardrail: Guardrail | null;
  rag_backend: string | null;
  metricas: Metricas;
  trace_id: string | null;
}

export interface Dependencia {
  nombre: string;
  estado: "ok" | "error" | "deshabilitado";
  detalle: string | null;
  latencia_ms: number | null;
}

export interface HealthResponse {
  estado: "ok" | "degradado" | "error";
  version: string;
  dependencias: Dependencia[];
}

// ---- Clientes y facturas (app/schemas/documentos.py) ----

export const SECTORES = [
  "Panadería y alimentos",
  "Textil y confección",
  "Comercio minorista",
  "Servicios profesionales",
  "Transporte",
] as const;
export const CLASIFICACIONES = ["Normal", "CPP", "Deficiente", "Dudoso", "Pérdida"] as const;
export const PRODUCTOS = ["Préstamo Capital de Trabajo Pyme", "Línea Revolvente Pyme"] as const;
export const PLAZOS = [6, 12, 18, 24, 36] as const;

export interface ClienteRequest {
  ruc: string;
  razon_social: string;
  sector: (typeof SECTORES)[number];
  clasificacion: (typeof CLASIFICACIONES)[number];
  cliente_desde: string;
  fecha_ultima_evaluacion: string;
  cuotas_vigentes: number;
  oferta_vigente: { producto: (typeof PRODUCTOS)[number]; monto: number; plazo_meses: (typeof PLAZOS)[number] };
  ruc_relacionados: string[];
}

export interface ClienteResumen {
  ruc: string;
  razon_social: string;
  sector: string;
  clasificacion: string;
  cliente_desde: string;
  fecha_ultima_evaluacion: string;
  cuotas_vigentes: number;
  oferta_vigente: ClienteRequest["oferta_vigente"];
  origen: "demo" | "registrado";
  facturas: number;
}

export interface FacturaCargada {
  numero: string | null;
  emisor: string | null;
  ruc_emisor: string | null;
  cliente: string | null;
  ruc_cliente: string | null;
  fecha_emision: string | null;
  moneda: string;
  subtotal: number | null;
  igv: number | null;
  total: number | null;
  items: number;
  confianza: Record<string, number>;
  campos_baja_confianza: string[];
  observaciones: string[];
  documento: string;
  almacen: string;
  origen: "demo" | "registrado";
  trace_id: string | null;
}

export interface ErrorApi {
  error: { codigo: string; mensaje: string; trace_id: string | null; detalle?: unknown };
}
