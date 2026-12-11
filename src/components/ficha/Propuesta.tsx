import type { ResultadoOferta } from "../../api/types";
import { decisionVisual, fecha, soles } from "../../lib/formato";
import { Icono, Insignia } from "../comun";

const porcentaje = (v: number | undefined) => (v == null ? "—" : `${(v * 100).toFixed(0)} %`);

/** Resultado de calcular_oferta en lenguaje del asesor: monto propuesto, decisión y cómo se llegó a él. */
export function Propuesta({ resultado }: { resultado: ResultadoOferta }) {
  if (resultado.estado === "NO_CUMPLE_REQUISITOS")
    return (
      <section className="propuesta propuesta-alerta">
        <div className="propuesta-encabezado">
          <Icono nombre="alerta" />
          <div>
            <h3>El cliente no califica para una reevaluación</h3>
            <p>Se mantiene la oferta actual. Motivos:</p>
          </div>
        </div>
        <ul className="lista-simple">
          {(resultado.requisitos_incumplidos ?? []).map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>
    );

  if (resultado.estado !== "CALCULADO")
    return (
      <section className="propuesta propuesta-alerta">
        <div className="propuesta-encabezado">
          <Icono nombre="alerta" />
          <div>
            <h3>No se pudo completar el cálculo</h3>
            <p>{resultado.mensaje ?? resultado.error ?? "Revisa la conversación con el Copiloto."}</p>
          </div>
        </div>
      </section>
    );

  const decision = decisionVisual(resultado.decision);
  const mejoraNegativa = (resultado.mejora ?? "").startsWith("-");
  const enviarAlComite = decision.titulo === "Va al Comité de Créditos";

  return (
    <section className={`propuesta propuesta-${decision.tono}`} aria-label="Propuesta de oferta">
      <div className="propuesta-principal">
        <div>
          <p className="sobretitulo">Monto máximo propuesto</p>
          <p className="monto-destacado">{enviarAlComite ? "Sin monto" : soles(resultado.paso_5_monto_maximo)}</p>
          <p className="tenue">
            a {resultado.plazo_meses} meses · evaluado al {fecha(resultado.fecha_evaluacion)}
          </p>
        </div>
        <div className="comparativo">
          <div>
            <small>Oferta actual</small>
            <strong>{soles(resultado.oferta_vigente)}</strong>
          </div>
          <div>
            <small>Variación</small>
            <strong className={mejoraNegativa ? "texto-alerta" : "texto-exito"}>
              {mejoraNegativa ? "" : "+"}
              {resultado.mejora}
            </strong>
          </div>
        </div>
      </div>

      <div className={`decision decision-${decision.tono}`}>
        <Insignia tono={decision.tono}>{decision.titulo}</Insignia>
        <p>{decision.detalle}</p>
        {resultado.tope_cpp_aplicado && (
          <p className="nota">Cliente con clasificación CPP: la mejora se limitó al 25 % sobre la oferta actual.</p>
        )}
      </div>

      <details className="calculo">
        <summary>¿Cómo se calculó?</summary>
        <ol className="pasos-calculo">
          <li>
            <span>Ingreso mensual sustentado (promedio de ventas sin IGV)</span>
            <strong>{soles(resultado.paso_1_ims)}</strong>
          </li>
          <li>
            <span>
              Ajuste por concentración en un comprador
              <small>{resultado.paso_2_concentracion}</small>
            </span>
            <strong>{soles(resultado.paso_2_ims_ajustado)}</strong>
          </li>
          <li>
            <span>Flujo disponible (margen del sector {porcentaje(resultado.margen_sector)})</span>
            <strong>{soles(resultado.paso_3_flujo_disponible)}</strong>
          </li>
          <li>
            <span>
              Cuota máxima
              <small>descontando cuotas vigentes de {soles(resultado.cuotas_vigentes)}</small>
            </span>
            <strong>{soles(resultado.paso_4_cuota_maxima)}</strong>
          </li>
          <li>
            <span>Monto máximo (cuota × factor de plazo {resultado.factor_plazo})</span>
            <strong>{soles(resultado.paso_5_monto_maximo)}</strong>
          </li>
        </ol>
        <p className="tenue">
          Facturas usadas: {(resultado.facturas_usadas ?? []).join(", ") || "—"}
          {resultado.tipo_cambio_usd ? ` · Tipo de cambio S/ ${resultado.tipo_cambio_usd} por dólar` : ""}
        </p>
      </details>

      <p className="pie-propuesta">
        <Icono nombre="libro" tamano={14} /> Según la política POL-CRE-PYME-022 · Datos simulados para capacitación
      </p>
    </section>
  );
}
