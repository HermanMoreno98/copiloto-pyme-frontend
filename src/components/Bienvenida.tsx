import type { ClienteResumen, ResultadoOferta } from "../api/types";
import { reevaluable, saludo, soles } from "../lib/formato";
import { Icono } from "./comun";

interface Props {
  clientes: ClienteResumen[];
  propuestas: Record<string, ResultadoOferta>;
  onNuevo: () => void;
  onSeleccionar: (ruc: string) => void;
}

/** Portada del escritorio cuando no hay un cliente abierto: resumen de la cartera y cómo trabajar con el Copiloto. */
export function Bienvenida({ clientes, propuestas, onNuevo, onSeleccionar }: Props) {
  const aptos = clientes.filter((c) => reevaluable(c.clasificacion));
  const total = clientes.reduce((s, c) => s + c.oferta_vigente.monto, 0);
  const evaluados = Object.values(propuestas).filter((p) => p.estado === "CALCULADO").length;
  const siguiente = aptos.find((c) => !propuestas[c.ruc]);

  return (
    <div className="bienvenida">
      <section className="tarjeta bienvenida-hero">
        <p className="sobretitulo">{saludo()}</p>
        <h1>¿A qué cliente le revisamos la oferta hoy?</h1>
        <p className="tenue">
          Elige un cliente de tu cartera, carga sus facturas de venta y el Copiloto calcula la nueva oferta según la política de crédito pyme. Tú
          das el visto bueno final.
        </p>
        <div className="acciones">
          {siguiente && (
            <button className="btn btn-primario" onClick={() => onSeleccionar(siguiente.ruc)}>
              Revisar {siguiente.razon_social}
            </button>
          )}
          <button className="btn btn-secundario" onClick={onNuevo}>
            <Icono nombre="mas" tamano={16} /> Registrar nuevo cliente
          </button>
        </div>
      </section>

      <section className="indicadores" aria-label="Resumen de la cartera">
        <div className="tarjeta indicador">
          <small>Clientes en cartera</small>
          <strong>{clientes.length}</strong>
        </div>
        <div className="tarjeta indicador">
          <small>Pueden reevaluarse</small>
          <strong>{aptos.length}</strong>
          <span className="tenue">Clasificación Normal o CPP</span>
        </div>
        <div className="tarjeta indicador">
          <small>Ofertas vigentes</small>
          <strong>{soles(total)}</strong>
        </div>
        <div className="tarjeta indicador">
          <small>Propuestas de hoy</small>
          <strong>{evaluados}</strong>
        </div>
      </section>

      <section className="tarjeta como-funciona">
        <h2>Así trabajas con el Copiloto</h2>
        <ol>
          <li>
            <span className="paso-numero">1</span>
            <div>
              <strong>Carga las facturas</strong>
              <p className="tenue">Lee los importes de cada PDF y avisa si alguna no sirve (compras, duplicadas o en dólares).</p>
            </div>
          </li>
          <li>
            <span className="paso-numero">2</span>
            <div>
              <strong>Pide la evaluación</strong>
              <p className="tenue">Revisa el perfil y la política, y te muestra qué usará antes de calcular.</p>
            </div>
          </li>
          <li>
            <span className="paso-numero">3</span>
            <div>
              <strong>Recibe la propuesta</strong>
              <p className="tenue">Monto máximo, variación frente a la oferta actual y a quién derivar si corresponde.</p>
            </div>
          </li>
        </ol>
      </section>
    </div>
  );
}
