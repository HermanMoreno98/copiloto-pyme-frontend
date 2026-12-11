import { useEffect, useRef, useState, type FormEvent } from "react";
import { CLASIFICACIONES, PLAZOS, PRODUCTOS, SECTORES, type ClienteRequest } from "../../api/types";
import { Icono } from "../comun";

const VACIO: ClienteRequest = {
  ruc: "",
  razon_social: "",
  sector: SECTORES[0],
  clasificacion: "Normal",
  cliente_desde: "",
  fecha_ultima_evaluacion: "",
  cuotas_vigentes: 0,
  oferta_vigente: { producto: PRODUCTOS[0], monto: 0, plazo_meses: 24 },
  ruc_relacionados: [],
};

/** Empresa ficticia que acompaña a las facturas de data/facturas_demo_nuevas (datos sintéticos). */
const EJEMPLO: ClienteRequest = {
  ruc: "20999999991",
  razon_social: "Consultora Contable Misti S.A.C.",
  sector: "Servicios profesionales",
  clasificacion: "Normal",
  cliente_desde: "2021-04-12",
  fecha_ultima_evaluacion: "2026-02-15",
  cuotas_vigentes: 300,
  oferta_vigente: { producto: "Línea Revolvente Pyme", monto: 10000, plazo_meses: 24 },
  ruc_relacionados: [],
};

interface Props {
  abierto: boolean;
  ocupado: boolean;
  error: string | null;
  onCerrar: () => void;
  onRegistrar: (cliente: ClienteRequest) => Promise<boolean>;
}

export function NuevoClienteDialogo({ abierto, ocupado, error, onCerrar, onRegistrar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [datos, setDatos] = useState<ClienteRequest>(VACIO);
  const [relacionados, setRelacionados] = useState("");
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierto && !d.open) {
      setDatos(VACIO);
      setRelacionados("");
      setEnviado(false);
      d.showModal();
    } else if (!abierto && d.open) d.close();
  }, [abierto]);

  const cambiar = <K extends keyof ClienteRequest>(campo: K, valor: ClienteRequest[K]) => setDatos((d) => ({ ...d, [campo]: valor }));
  const cambiarOferta = <K extends keyof ClienteRequest["oferta_vigente"]>(campo: K, valor: ClienteRequest["oferta_vigente"][K]) =>
    setDatos((d) => ({ ...d, oferta_vigente: { ...d.oferta_vigente, [campo]: valor } }));

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviado(true);
    const ruc_relacionados = relacionados
      .split(/[\s,;]+/)
      .map((r) => r.trim())
      .filter(Boolean);
    if (await onRegistrar({ ...datos, ruc_relacionados })) onCerrar();
  };

  return (
    <dialog ref={dialogo} className="dialogo" onClose={onCerrar} aria-labelledby="titulo-nuevo-cliente">
      <form onSubmit={enviar}>
        <header className="dialogo-cabecera">
          <div>
            <h2 id="titulo-nuevo-cliente">Nuevo cliente pyme</h2>
            <p className="tenue">Datos del perfil que pide la política y que no aparecen en las facturas.</p>
          </div>
          <button type="button" className="btn-icono" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" />
          </button>
        </header>

        <div className="dialogo-cuerpo">
          <button type="button" className="btn btn-texto" onClick={() => setDatos(EJEMPLO)}>
            Usar empresa de ejemplo (Consultora Contable Misti)
          </button>

          <fieldset>
            <legend>Empresa</legend>
            <div className="rejilla-form">
              <label>
                RUC
                <input value={datos.ruc} onChange={(e) => cambiar("ruc", e.target.value.replace(/\D/g, ""))} inputMode="numeric" pattern="\d{11}" maxLength={11} required placeholder="11 dígitos" />
              </label>
              <label className="ancho">
                Razón social
                <input value={datos.razon_social} onChange={(e) => cambiar("razon_social", e.target.value)} required minLength={3} />
              </label>
              <label>
                Sector
                <select value={datos.sector} onChange={(e) => cambiar("sector", e.target.value as ClienteRequest["sector"])}>
                  {SECTORES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Clasificación SBS
                <select value={datos.clasificacion} onChange={(e) => cambiar("clasificacion", e.target.value as ClienteRequest["clasificacion"])}>
                  {CLASIFICACIONES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Cliente desde
                <input type="date" value={datos.cliente_desde} onChange={(e) => cambiar("cliente_desde", e.target.value)} required />
              </label>
              <label>
                Última evaluación
                <input type="date" value={datos.fecha_ultima_evaluacion} onChange={(e) => cambiar("fecha_ultima_evaluacion", e.target.value)} required />
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend>Oferta actual y deuda</legend>
            <div className="rejilla-form">
              <label className="ancho">
                Producto
                <select value={datos.oferta_vigente.producto} onChange={(e) => cambiarOferta("producto", e.target.value as ClienteRequest["oferta_vigente"]["producto"])}>
                  {PRODUCTOS.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
              <label>
                Monto (S/)
                <input type="number" min={1} step="0.01" value={datos.oferta_vigente.monto || ""} onChange={(e) => cambiarOferta("monto", Number(e.target.value))} required />
              </label>
              <label>
                Plazo
                <select value={datos.oferta_vigente.plazo_meses} onChange={(e) => cambiarOferta("plazo_meses", Number(e.target.value) as ClienteRequest["oferta_vigente"]["plazo_meses"])}>
                  {PLAZOS.map((p) => (
                    <option key={p} value={p}>
                      {p} meses
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Cuotas vigentes al mes (S/)
                <input type="number" min={0} step="0.01" value={datos.cuotas_vigentes} onChange={(e) => cambiar("cuotas_vigentes", Number(e.target.value))} required />
              </label>
              <label className="ancho">
                RUC de empresas vinculadas (opcional)
                <input value={relacionados} onChange={(e) => setRelacionados(e.target.value)} placeholder="Separados por coma" />
              </label>
            </div>
          </fieldset>

          {enviado && error && (
            <p className="aviso aviso-alerta" role="alert">
              <Icono nombre="alerta" /> {error}
            </p>
          )}
          <p className="tenue nota">Usa solo datos ficticios: este entorno es de capacitación.</p>
        </div>

        <footer className="dialogo-pie">
          <button type="button" className="btn btn-secundario" onClick={onCerrar}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={ocupado}>
            {ocupado ? "Registrando…" : "Registrar cliente"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
