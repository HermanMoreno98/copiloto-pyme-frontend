import { useState } from "react";
import type { Aprobacion } from "../api/types";
import { Icono } from "./comun";

interface Props {
  aprobacion: Aprobacion;
  cargando: boolean;
  onResolver: (id: string, aprobado: boolean, comentario?: string) => void;
  compacto?: boolean;
}

/** Human-in-the-loop: el Copiloto no calcula la oferta sin el visto bueno del asesor. */
export function VistoBueno({ aprobacion, cargando, onResolver, compacto = false }: Props) {
  const [rechazando, setRechazando] = useState(false);
  const [comentario, setComentario] = useState("");

  return (
    <section className={`visto-bueno ${compacto ? "compacto" : ""}`} aria-live="polite">
      <div className="visto-bueno-cabecera">
        <span className="visto-bueno-icono">
          <Icono nombre="escudo" />
        </span>
        <div>
          <h3>Tu visto bueno antes de calcular</h3>
          <p>Revisa lo que el Copiloto usará. Nada se calcula sin tu aprobación.</p>
        </div>
      </div>

      <ul className="visto-bueno-lista">
        {aprobacion.detalle.map((linea) => (
          <li key={linea}>
            <Icono nombre="check" tamano={16} /> {linea}
          </li>
        ))}
      </ul>

      {rechazando ? (
        <div className="visto-bueno-rechazo">
          <label htmlFor={`motivo-${aprobacion.id}`}>¿Por qué no lo apruebas? (opcional)</label>
          <textarea
            id={`motivo-${aprobacion.id}`}
            rows={2}
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            placeholder="Ej.: falta confirmar el importe de una factura con el cliente"
          />
          <div className="acciones">
            <button className="btn btn-secundario" onClick={() => setRechazando(false)} disabled={cargando}>
              Volver
            </button>
            <button className="btn btn-peligro" onClick={() => onResolver(aprobacion.id, false, comentario.trim() || undefined)} disabled={cargando}>
              Confirmar que no apruebo
            </button>
          </div>
        </div>
      ) : (
        <div className="acciones">
          <button className="btn btn-secundario" onClick={() => setRechazando(true)} disabled={cargando}>
            No aprobar
          </button>
          <button className="btn btn-primario" onClick={() => onResolver(aprobacion.id, true)} disabled={cargando}>
            <Icono nombre="check" tamano={16} /> Aprobar y calcular
          </button>
        </div>
      )}
    </section>
  );
}
