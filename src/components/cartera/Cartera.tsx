import { useMemo, useState } from "react";
import type { ClienteResumen, ResultadoOferta } from "../../api/types";
import { decisionVisual, soles, tonoClasificacion } from "../../lib/formato";
import { Icono, Insignia } from "../comun";

interface Props {
  clientes: ClienteResumen[];
  seleccionado: string | null;
  propuestas: Record<string, ResultadoOferta>;
  onSeleccionar: (ruc: string) => void;
  onNuevo: () => void;
}

export function Cartera({ clientes, seleccionado, propuestas, onSeleccionar, onNuevo }: Props) {
  const [filtro, setFiltro] = useState("");
  const visibles = useMemo(() => {
    const f = filtro.trim().toLowerCase();
    return f ? clientes.filter((c) => c.razon_social.toLowerCase().includes(f) || c.ruc.includes(f)) : clientes;
  }, [clientes, filtro]);

  return (
    <aside className="cartera" aria-label="Mi cartera">
      <div className="cartera-cabecera">
        <div>
          <h2>Mi cartera</h2>
          <small>{clientes.length} clientes pyme</small>
        </div>
        <button className="btn btn-primario btn-chico" onClick={onNuevo}>
          <Icono nombre="mas" tamano={16} /> Nuevo
        </button>
      </div>

      <label className="buscador">
        <Icono nombre="buscar" tamano={16} />
        <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Buscar por nombre o RUC" aria-label="Buscar cliente" />
      </label>

      <ul className="lista-clientes">
        {visibles.map((c) => {
          const propuesta = propuestas[c.ruc];
          const calculada = propuesta?.estado === "CALCULADO";
          return (
            <li key={c.ruc}>
              <button className={`tarjeta-cliente ${c.ruc === seleccionado ? "activa" : ""}`} onClick={() => onSeleccionar(c.ruc)}>
                <span className="iniciales">{iniciales(c.razon_social)}</span>
                <span className="tarjeta-cliente-cuerpo">
                  <strong>{c.razon_social}</strong>
                  <small>
                    RUC {c.ruc} · {c.sector}
                  </small>
                  <span className="tarjeta-cliente-pie">
                    <Insignia tono={tonoClasificacion(c.clasificacion)}>{c.clasificacion}</Insignia>
                    {calculada ? (
                      <Insignia tono={decisionVisual(propuesta.decision).tono} titulo={propuesta.decision}>
                        Propuesta {soles(propuesta.paso_5_monto_maximo)}
                      </Insignia>
                    ) : (
                      <small className="tenue">Oferta {soles(c.oferta_vigente.monto)}</small>
                    )}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {visibles.length === 0 && <li className="vacio">No hay clientes que coincidan con “{filtro}”.</li>}
      </ul>
    </aside>
  );
}

function iniciales(nombre: string) {
  const palabras = nombre.replace(/S\.?A\.?C?\.?|E\.I\.R\.L\.?|S\.R\.L\.?/gi, "").split(/\s+/).filter((p) => p.length > 2);
  return (palabras[0]?.[0] ?? "") + (palabras[1]?.[0] ?? "");
}
