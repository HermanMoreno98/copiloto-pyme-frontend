// Formato y traducción de estados técnicos a lenguaje de negocio para el asesor pyme.
import type { FacturaCargada } from "../api/types";

export type Tono = "exito" | "atencion" | "alerta" | "info" | "neutral";

const formatoSoles = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN", minimumFractionDigits: 2 });
const formatoDolares = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const soles = (valor: number | null | undefined) => (valor == null ? "—" : formatoSoles.format(valor));

export const monto = (valor: number | null | undefined, moneda = "PEN") =>
  valor == null ? "—" : moneda === "USD" ? `US$ ${formatoDolares.format(valor)}` : soles(valor);

/** "2026-11-05" → "05/11/2026" */
export const fecha = (iso: string | null | undefined) => {
  if (!iso) return "—";
  const [anio, mes, dia] = iso.slice(0, 10).split("-");
  return dia && mes && anio ? `${dia}/${mes}/${anio}` : iso;
};

export const tonoClasificacion = (clasificacion: string): Tono =>
  clasificacion === "Normal" ? "exito" : clasificacion === "CPP" ? "atencion" : "alerta";

export const reevaluable = (clasificacion: string) => clasificacion === "Normal" || clasificacion === "CPP";

/** Decisión de la sección 5 de la política, explicada para el asesor. */
export function decisionVisual(decision = ""): { tono: Tono; titulo: string; detalle: string } {
  if (decision.startsWith("Mejora automática"))
    return { tono: "exito", titulo: "Mejora automática", detalle: "Puedes ofrecer la nueva oferta al cliente, sujeta a la firma del contrato." };
  if (decision.includes("analista"))
    return { tono: "atencion", titulo: "Requiere revisión de Riesgos", detalle: "Propón la oferta y deriva el caso a un analista de Riesgos Pyme (respuesta en 48 horas hábiles)." };
  if (decision.includes("Comité"))
    return { tono: "alerta", titulo: "Va al Comité de Créditos", detalle: "La mejora es muy alta: no propongas un monto y deriva el caso al Comité de Créditos Pyme." };
  if (decision.startsWith("Mantener"))
    return { tono: "neutral", titulo: "Se mantiene la oferta actual", detalle: "Las facturas no sustentan una oferta mayor. La oferta actual no se reduce." };
  return { tono: "neutral", titulo: decision || "Sin decisión", detalle: "" };
}

/** Estado preliminar de una factura cargada, a partir de las observaciones del backend. */
export function estadoFactura(f: FacturaCargada): { tono: Tono; etiqueta: string; detalle: string } {
  const obs = f.observaciones;
  if (obs.some((o) => o.startsWith("V1")))
    return { tono: "alerta", etiqueta: "No sustenta ingresos", detalle: "Es una factura de compra: el emisor no es el cliente." };
  if (obs.some((o) => o.startsWith("V4")))
    return { tono: "atencion", etiqueta: "Duplicada", detalle: "Esta factura ya fue cargada; se cuenta una sola vez." };
  if (obs.some((o) => o.startsWith("V7")))
    return {
      tono: "atencion",
      etiqueta: f.campos_baja_confianza.includes("InvoiceTotal") ? "Confirmar importe" : "Confirmar datos",
      detalle: "La lectura automática tuvo baja confianza: compáralo con el documento. Lo confirmas al dar tu visto bueno.",
    };
  if (f.moneda === "USD")
    return { tono: "info", etiqueta: "En dólares", detalle: "Se convertirá con el tipo de cambio del día de evaluación." };
  return { tono: "exito", etiqueta: "Sustenta ingresos", detalle: "Lectura correcta, sin observaciones." };
}

/** Acciones del Copiloto contadas en lenguaje de negocio (en lugar del nombre técnico de la Tool). */
export const ACCIONES: Record<string, string> = {
  buscar_politica: "Revisó la política de crédito",
  consultar_perfil_cliente: "Consultó el perfil del cliente",
  validar_facturas_cliente: "Validó las facturas",
  consultar_tipo_cambio: "Consultó el tipo de cambio",
  calcular_oferta: "Calculó la oferta",
};

/** Etiqueta de alcance del agente traducida para el asesor (EN ALCANCE no se muestra). */
export function etiquetaAsesor(etiqueta: string | null): { texto: string; tono: Tono } | null {
  if (!etiqueta || etiqueta.startsWith("EN ALCANCE")) return null;
  if (etiqueta.startsWith("OTRA ESPECIALIDAD")) {
    const agente = etiqueta.split(":")[1]?.trim();
    return { texto: `Corresponde a ${agente || "otra área del banco"}`, tono: "info" };
  }
  return { texto: "Fuera de mi especialidad", tono: "neutral" };
}

/** Saludo según la hora local. */
export const saludo = () => {
  const hora = new Date().getHours();
  return hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
};
