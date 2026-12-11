import { useRef, useState } from "react";
import type { FacturaCargada } from "../../api/types";
import type { ResultadoCarga } from "../../hooks/useClientes";
import { estadoFactura, fecha, monto } from "../../lib/formato";
import { Icono, Insignia } from "../comun";

interface Props {
  facturas: FacturaCargada[];
  cargas: ResultadoCarga[];
  ocupado: boolean;
  tecnico: boolean;
  onSubir: (archivos: File[]) => void;
}

export function FacturasSeccion({ facturas, cargas, ocupado, tecnico, onSubir }: Props) {
  const entrada = useRef<HTMLInputElement>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const sustentan = facturas.filter((f) => estadoFactura(f).tono !== "alerta").length;

  const recibir = (lista: FileList | null) => {
    const archivos = Array.from(lista ?? []);
    if (archivos.length) onSubir(archivos);
  };

  return (
    <section className="tarjeta seccion" aria-labelledby="titulo-facturas">
      <div className="seccion-cabecera">
        <div>
          <h3 id="titulo-facturas">
            <Icono nombre="documento" /> Facturas de venta
          </h3>
          <p className="tenue">
            {facturas.length === 0
              ? "Aún no hay facturas. La política pide al menos 3, de 3 meses distintos, de los últimos 6 meses."
              : `${facturas.length} cargadas · ${sustentan} sustentan ingresos`}
          </p>
        </div>
      </div>

      <div
        className={`zona-carga ${arrastrando ? "arrastrando" : ""} ${ocupado ? "ocupada" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setArrastrando(true);
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => {
          e.preventDefault();
          setArrastrando(false);
          if (!ocupado) recibir(e.dataTransfer.files);
        }}
      >
        <Icono nombre="subir" tamano={22} />
        <div>
          <strong>{ocupado ? "Leyendo facturas…" : "Arrastra aquí las facturas del cliente"}</strong>
          <small>PDF, JPG o PNG. El Copiloto lee los importes y revisa que el documento sea seguro.</small>
        </div>
        <button className="btn btn-secundario" onClick={() => entrada.current?.click()} disabled={ocupado}>
          Elegir archivos
        </button>
        <input
          ref={entrada}
          type="file"
          multiple
          hidden
          accept=".pdf,.jpg,.jpeg,.png,.tif,.tiff,application/pdf,image/*"
          onChange={(e) => {
            recibir(e.target.files);
            e.target.value = "";
          }}
          aria-label="Elegir facturas"
        />
      </div>

      {cargas.length > 0 && (
        <ul className="cargas" aria-live="polite">
          {cargas.map((c) => (
            <li key={c.archivo} className={`carga carga-${c.estado}`}>
              <span className="carga-icono">{c.estado === "cargando" ? <span className="girador" /> : <Icono nombre={c.estado === "ok" ? "check" : "alerta"} tamano={16} />}</span>
              <span className="carga-nombre">{c.archivo}</span>
              <span className="carga-detalle">
                {c.estado === "cargando" && "Leyendo…"}
                {c.estado === "ok" && c.factura && `Factura ${c.factura.numero ?? "sin número"} · ${monto(c.factura.total, c.factura.moneda)}`}
                {c.estado === "error" && c.error}
              </span>
            </li>
          ))}
        </ul>
      )}

      {facturas.length > 0 && (
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th>Factura</th>
                <th>Fecha</th>
                <th>Comprador</th>
                <th className="num">Total</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {facturas.map((f, i) => {
                const estado = estadoFactura(f);
                return (
                  <tr key={`${f.numero}-${i}`}>
                    <td>
                      <strong>{f.numero ?? "—"}</strong>
                      {f.origen === "registrado" && <small className="tenue bloque">Cargada por ti</small>}
                    </td>
                    <td>{fecha(f.fecha_emision)}</td>
                    <td className="celda-larga">{f.cliente ?? "—"}</td>
                    <td className="num">{monto(f.total, f.moneda)}</td>
                    <td>
                      <span className="insignias">
                        <Insignia tono={estado.tono} titulo={estado.detalle}>
                          {estado.etiqueta}
                        </Insignia>
                        {f.moneda === "USD" && estado.etiqueta !== "En dólares" && <Insignia tono="info">En dólares</Insignia>}
                      </span>
                      {tecnico && f.observaciones.length > 0 && <small className="tenue bloque observaciones">{f.observaciones.join(" · ")}</small>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
