import { useState } from "react";
import type { HealthResponse } from "../api/types";
import { Icono } from "./comun";

const NOMBRES_SERVICIO: Record<string, string> = {
  azure_openai: "Azure OpenAI (modelo)",
  ai_search: "Azure AI Search (política)",
  content_safety: "Content Safety (seguridad)",
  document_intelligence: "Document Intelligence (facturas)",
  almacenamiento: "Almacenamiento de documentos",
};

interface Props {
  salud: HealthResponse | null;
  errorSalud: string | null;
  verificar: () => void;
  tecnico: boolean;
  setTecnico: (v: boolean) => void;
  oscuro: boolean;
  setOscuro: (v: boolean) => void;
}

export function BarraSuperior({ salud, errorSalud, verificar, tecnico, setTecnico, oscuro, setOscuro }: Props) {
  const [abierto, setAbierto] = useState(false);
  const estado = errorSalud ? "error" : !salud ? "cargando" : salud.estado;
  const texto = { ok: "Sistema disponible", degradado: "Funcionamiento parcial", error: "Sin conexión", cargando: "Verificando…" }[estado];

  return (
    <header className="barra">
      <div className="marca">
        <span className="marca-logo" aria-hidden="true">
          <svg viewBox="0 0 32 32" width="30" height="30">
            <rect width="32" height="32" rx="9" fill="var(--primario)" />
            <path d="M8 21l5-6 4 3 7-9" stroke="var(--dorado)" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div>
          <strong>Copiloto Pyme</strong>
          <small>Banca Pyme · Reevaluación de ofertas</small>
        </div>
      </div>

      <div className="barra-acciones">
        <div className="estado-sistema">
          <button className={`pildora-estado ${estado}`} onClick={() => setAbierto((v) => !v)} aria-expanded={abierto}>
            <span className="punto" /> {texto}
          </button>
          {abierto && (
            <div className="popover" role="dialog" aria-label="Estado de los servicios">
              <p className="popover-titulo">Servicios del Copiloto</p>
              {salud ? (
                <ul className="lista-servicios">
                  {salud.dependencias.map((d) => (
                    <li key={d.nombre}>
                      <span className={`punto ${d.estado}`} />
                      <span>{NOMBRES_SERVICIO[d.nombre] ?? d.nombre}</span>
                      {tecnico && d.latencia_ms != null && <small>{Math.round(d.latencia_ms)} ms</small>}
                      {tecnico && d.detalle && d.estado !== "ok" && <small className="detalle-error">{d.detalle}</small>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="tenue">{errorSalud ?? "Verificando…"}</p>
              )}
              <button className="btn btn-texto" onClick={verificar}>
                <Icono nombre="reiniciar" tamano={15} /> Verificar de nuevo
              </button>
            </div>
          )}
        </div>

        <label className="interruptor" title="Muestra Tools, tokens, costo, latencia y trace_id de cada respuesta">
          <input type="checkbox" checked={tecnico} onChange={(e) => setTecnico(e.target.checked)} />
          <span className="interruptor-pista" />
          <span>Vista técnica</span>
        </label>

        <button className="btn-icono" onClick={() => setOscuro(!oscuro)} aria-label={oscuro ? "Usar tema claro" : "Usar tema oscuro"}>
          <Icono nombre={oscuro ? "sol" : "luna"} />
        </button>

        <div className="asesor" title="Sesión de demostración">
          <span className="avatar">AN</span>
          <div>
            <strong>Asesor de negocios</strong>
            <small>Agencia demo</small>
          </div>
        </div>
      </div>
    </header>
  );
}
