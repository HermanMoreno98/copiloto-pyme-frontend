import { useState } from "react";
import { PLAZOS, type Aprobacion, type ClienteResumen, type FacturaCargada, type ResultadoOferta } from "../../api/types";
import type { ResultadoCarga } from "../../hooks/useClientes";
import { estadoFactura, fecha, reevaluable, soles, tonoClasificacion } from "../../lib/formato";
import { Icono, Insignia } from "../comun";
import { VistoBueno } from "../VistoBueno";
import { FacturasSeccion } from "./FacturasSeccion";
import { Propuesta } from "./Propuesta";

/** Fecha de evaluación sugerida: el entorno de demostración tiene tipos de cambio sintéticos hasta nov-2026. */
export const FECHA_EVALUACION_DEMO = import.meta.env.VITE_FECHA_EVALUACION ?? "2026-11-05";

interface Props {
  cliente: ClienteResumen;
  facturas: FacturaCargada[];
  cargas: ResultadoCarga[];
  ocupado: boolean;
  tecnico: boolean;
  propuesta: ResultadoOferta | undefined;
  aprobacion: Aprobacion | null;
  evaluando: boolean;
  onSubir: (archivos: File[]) => void;
  onEvaluar: (fechaIso: string, plazo: number) => void;
  onResolver: (id: string, aprobado: boolean, comentario?: string) => void;
}

export function FichaCliente(props: Props) {
  const { cliente, facturas, propuesta, aprobacion, evaluando } = props;
  const [fechaEval, setFechaEval] = useState(FECHA_EVALUACION_DEMO);
  const [plazo, setPlazo] = useState<number>(cliente.oferta_vigente.plazo_meses);
  const sustentan = facturas.filter((f) => estadoFactura(f).tono !== "alerta").length;
  const califica = reevaluable(cliente.clasificacion);

  const paso = propuesta ? 3 : aprobacion || evaluando ? 2 : sustentan > 0 ? 2 : 1;
  const pasos = [
    { n: 1, titulo: "Facturas", detalle: sustentan ? `${sustentan} sustentan ingresos` : "Carga las facturas de venta" },
    { n: 2, titulo: "Evaluación", detalle: aprobacion ? "Espera tu visto bueno" : evaluando ? "El Copiloto está revisando" : "Valida y calcula" },
    { n: 3, titulo: "Propuesta", detalle: propuesta ? "Lista para conversar con el cliente" : "Monto y decisión" },
  ];

  return (
    <div className="ficha">
      <section className="tarjeta ficha-cabecera">
        <div className="ficha-identidad">
          <h1>{cliente.razon_social}</h1>
          <p className="tenue">
            RUC {cliente.ruc} · {cliente.sector} · Cliente desde {fecha(cliente.cliente_desde)}
          </p>
          <div className="ficha-insignias">
            <Insignia tono={tonoClasificacion(cliente.clasificacion)}>Clasificación {cliente.clasificacion}</Insignia>
            {cliente.origen === "registrado" ? <Insignia tono="info">Registrado por ti</Insignia> : <Insignia>Cliente de demostración</Insignia>}
          </div>
        </div>
        <dl className="ficha-datos">
          <div>
            <dt>Oferta actual</dt>
            <dd className="dato-grande">{soles(cliente.oferta_vigente.monto)}</dd>
            <dd className="tenue">
              {cliente.oferta_vigente.producto} · {cliente.oferta_vigente.plazo_meses} meses
            </dd>
          </div>
          <div>
            <dt>Cuotas vigentes</dt>
            <dd className="dato-grande">{soles(cliente.cuotas_vigentes)}</dd>
            <dd className="tenue">al mes</dd>
          </div>
          <div>
            <dt>Última evaluación</dt>
            <dd className="dato-grande">{fecha(cliente.fecha_ultima_evaluacion)}</dd>
          </div>
        </dl>
      </section>

      <ol className="pasos" aria-label="Avance de la reevaluación">
        {pasos.map((p) => (
          <li key={p.n} className={p.n < paso || (p.n === 3 && propuesta) ? "hecho" : p.n === paso ? "actual" : ""}>
            <span className="paso-numero">{p.n < paso || (p.n === 3 && propuesta) ? <Icono nombre="check" tamano={16} /> : p.n}</span>
            <span>
              <strong>{p.titulo}</strong>
              <small>{p.detalle}</small>
            </span>
          </li>
        ))}
      </ol>

      <FacturasSeccion facturas={facturas} cargas={props.cargas} ocupado={props.ocupado} tecnico={props.tecnico} onSubir={props.onSubir} />

      <section className="tarjeta seccion" aria-labelledby="titulo-evaluacion">
        <div className="seccion-cabecera">
          <div>
            <h3 id="titulo-evaluacion">
              <Icono nombre="calculo" /> Evaluación de la oferta
            </h3>
            <p className="tenue">El Copiloto revisa el perfil, valida las facturas con la política y te pide visto bueno antes de calcular.</p>
          </div>
        </div>

        {!califica && (
          <div className="aviso aviso-alerta">
            <Icono nombre="alerta" />
            <p>
              Con clasificación <strong>{cliente.clasificacion}</strong> la política no permite reevaluar la oferta. Puedes pedir la evaluación para
              dejar constancia, pero el resultado será mantener la oferta actual.
            </p>
          </div>
        )}

        <form
          className="form-evaluacion"
          onSubmit={(e) => {
            e.preventDefault();
            props.onEvaluar(fechaEval, plazo);
          }}
        >
          <label>
            Fecha de evaluación
            <input type="date" value={fechaEval} onChange={(e) => setFechaEval(e.target.value)} required />
          </label>
          <label>
            Plazo
            <select value={plazo} onChange={(e) => setPlazo(Number(e.target.value))}>
              {PLAZOS.map((p) => (
                <option key={p} value={p}>
                  {p} meses
                </option>
              ))}
            </select>
          </label>
          <button className="btn btn-primario" type="submit" disabled={evaluando || !!aprobacion || !fechaEval}>
            {evaluando ? (
              <>
                <span className="girador" /> Evaluando…
              </>
            ) : propuesta ? (
              "Evaluar de nuevo"
            ) : (
              "Evaluar oferta"
            )}
          </button>
        </form>

        {evaluando && !aprobacion && (
          <p className="progreso" aria-live="polite">
            <span className="girador" /> El Copiloto está revisando el perfil, las facturas y la política de crédito…
          </p>
        )}

        {aprobacion && <VistoBueno aprobacion={aprobacion} cargando={evaluando} onResolver={props.onResolver} />}
        {propuesta && !aprobacion && <Propuesta resultado={propuesta} />}
      </section>
    </div>
  );
}
