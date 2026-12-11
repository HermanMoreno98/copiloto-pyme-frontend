import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Aprobacion, ChatResponse, ClienteResumen } from "../../api/types";
import type { Mensaje } from "../../hooks/useChat";
import { ACCIONES, etiquetaAsesor } from "../../lib/formato";
import { Icono, Insignia, TextoFormateado } from "../comun";
import { VistoBueno } from "../VistoBueno";

interface Props {
  mensajes: Mensaje[];
  cargando: boolean;
  cliente: ClienteResumen | null;
  aprobacion: Aprobacion | null;
  aprobacionEnFicha: boolean;
  tecnico: boolean;
  onEnviar: (texto: string) => void;
  onResolver: (id: string, aprobado: boolean, comentario?: string) => void;
  onNueva: () => void;
}

function sugerencias(cliente: ClienteResumen | null) {
  if (cliente)
    return [
      `¿Qué facturas de ${cliente.razon_social} sustentan ingresos?`,
      `Muéstrame el perfil del cliente con RUC ${cliente.ruc}.`,
      `¿Qué margen operativo aplica al sector ${cliente.sector}?`,
      "¿Cuándo debo derivar el caso a un analista de Riesgos?",
    ];
  return [
    "¿Qué requisitos debe cumplir un cliente para reevaluar su oferta?",
    "¿Cómo se trata una factura emitida en dólares?",
    "¿Qué hago si una factura tiene importes poco legibles?",
    "¿Cuál es el tope de mejora para un cliente CPP?",
  ];
}

export function Asistente(props: Props) {
  const { mensajes, cargando, cliente, aprobacion, aprobacionEnFicha, tecnico } = props;
  const [texto, setTexto] = useState("");
  const fin = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fin.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [mensajes.length, cargando, aprobacion]);

  const enviar = () => {
    if (!texto.trim() || cargando) return;
    props.onEnviar(texto);
    setTexto("");
  };
  const alTeclear = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      enviar();
    }
  };

  return (
    <aside className="asistente" aria-label="Copiloto">
      <header className="asistente-cabecera">
        <div className="asistente-titulo">
          <span className="asistente-avatar">
            <Icono nombre="chat" tamano={16} />
          </span>
          <div>
            <h2>Copiloto</h2>
            <small>{cliente ? `Contexto: ${cliente.razon_social}` : "Consultas sobre la política de crédito pyme"}</small>
          </div>
        </div>
        {mensajes.length > 0 && (
          <button className="btn btn-texto btn-chico" onClick={props.onNueva} disabled={cargando}>
            Nueva conversación
          </button>
        )}
      </header>

      <div className="asistente-mensajes" aria-live="polite">
        {mensajes.length === 0 && (
          <div className="asistente-vacio">
            <p>
              <strong>Hola, soy tu Copiloto.</strong> Respondo con la política POL-CRE-PYME-022 y los datos del cliente, y siempre te pido visto
              bueno antes de calcular una oferta.
            </p>
            <p className="tenue">Prueba con una de estas consultas:</p>
            <div className="sugerencias">
              {sugerencias(cliente).map((s) => (
                <button key={s} className="sugerencia" onClick={() => props.onEnviar(s)} disabled={cargando}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {mensajes.map((m) => (
          <Burbuja key={m.id} mensaje={m} tecnico={tecnico} />
        ))}

        {cargando && (
          <div className="burbuja burbuja-copiloto pensando">
            <span className="puntos">
              <i />
              <i />
              <i />
            </span>
            Revisando…
          </div>
        )}

        {aprobacion &&
          (aprobacionEnFicha ? (
            <p className="nota-aprobacion">
              <Icono nombre="escudo" tamano={16} /> Te pedí visto bueno en la ficha del cliente, en «Evaluación de la oferta».
            </p>
          ) : (
            <VistoBueno aprobacion={aprobacion} cargando={cargando} onResolver={props.onResolver} compacto />
          ))}
        <div ref={fin} />
      </div>

      {mensajes.length > 0 && !cargando && (
        <div className="sugerencias sugerencias-fila">
          {sugerencias(cliente)
            .slice(0, 2)
            .map((s) => (
              <button key={s} className="sugerencia" onClick={() => props.onEnviar(s)}>
                {s}
              </button>
            ))}
        </div>
      )}

      <div className="compositor">
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={alTeclear}
          rows={2}
          maxLength={4000}
          placeholder={cliente ? `Pregunta sobre ${cliente.razon_social} o la política…` : "Escribe tu consulta…"}
          aria-label="Mensaje para el Copiloto"
        />
        <button className="btn btn-primario btn-enviar" onClick={enviar} disabled={cargando || !texto.trim()} aria-label="Enviar">
          <Icono nombre="enviar" tamano={18} />
        </button>
      </div>
      <p className="pie-asistente">Enter para enviar · Shift+Enter para nueva línea · Datos simulados</p>
    </aside>
  );
}

function Burbuja({ mensaje, tecnico }: { mensaje: Mensaje; tecnico: boolean }) {
  const r = mensaje.respuesta;
  if (mensaje.rol === "usuario") return <div className="burbuja burbuja-usuario">{mensaje.texto}</div>;
  if (mensaje.rol === "error")
    return (
      <div className="burbuja burbuja-error" role="alert">
        <Icono nombre="alerta" tamano={16} /> {mensaje.texto}
        {tecnico && mensaje.traceId && <small className="mono bloque">trace_id {mensaje.traceId}</small>}
      </div>
    );
  if (mensaje.rol === "sistema")
    return (
      <div className="burbuja burbuja-bloqueo" role="alert">
        <strong>
          <Icono nombre="escudo" tamano={16} /> Mensaje no enviado al Copiloto
        </strong>
        <p>Detectamos contenido que no cumple las reglas de uso (por ejemplo, instrucciones para saltarse la política). Reformula tu consulta.</p>
        {tecnico && r?.guardrail && <small className="mono bloque">Content Safety · {r.guardrail.motivo}</small>}
      </div>
    );

  const etiqueta = etiquetaAsesor(r?.etiqueta ?? null);
  const acciones = Array.from(new Set((r?.tools ?? []).map((t) => ACCIONES[t.nombre] ?? t.nombre)));
  return (
    <div className="burbuja burbuja-copiloto">
      {etiqueta && <Insignia tono={etiqueta.tono}>{etiqueta.texto}</Insignia>}
      <TextoFormateado texto={mensaje.texto} />
      {acciones.length > 0 && (
        <ul className="acciones-copiloto">
          {acciones.map((a) => (
            <li key={a}>
              <Icono nombre="check" tamano={13} /> {a}
            </li>
          ))}
        </ul>
      )}
      {r && r.citas.length > 0 && <Fuentes respuesta={r} />}
      {tecnico && r && <DetalleTecnico respuesta={r} />}
    </div>
  );
}

function Fuentes({ respuesta }: { respuesta: ChatResponse }) {
  return (
    <details className="fuentes">
      <summary>
        <Icono nombre="libro" tamano={14} /> {respuesta.citas.length === 1 ? "1 fuente de la política" : `${respuesta.citas.length} fuentes de la política`}
      </summary>
      <ul>
        {respuesta.citas.map((c, i) => (
          <li key={i}>
            <strong>
              {c.seccion}
              {c.pagina ? ` · pág. ${c.pagina}` : ""}
            </strong>
            <p>{c.extracto || c.texto}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}

function DetalleTecnico({ respuesta: r }: { respuesta: ChatResponse }) {
  const m = r.metricas;
  return (
    <details className="tecnico">
      <summary>
        <Icono nombre="codigo" tamano={14} /> Detalle técnico
      </summary>
      <dl>
        <dt>Estado</dt>
        <dd>
          {r.estado}
          {r.etiqueta ? ` · [${r.etiqueta}]` : ""}
        </dd>
        <dt>Latencia</dt>
        <dd>{(m.latencia_ms / 1000).toFixed(1)} s</dd>
        <dt>Tokens</dt>
        <dd>
          {m.tokens_entrada ?? "—"} entrada · {m.tokens_salida ?? "—"} salida
        </dd>
        <dt>Costo estimado</dt>
        <dd>{m.costo_estimado_usd != null ? `US$ ${m.costo_estimado_usd.toFixed(5)}` : "—"}</dd>
        {r.rag_backend && (
          <>
            <dt>Conocimiento</dt>
            <dd>{r.rag_backend}</dd>
          </>
        )}
        <dt>trace_id</dt>
        <dd className="mono">{r.trace_id ?? "—"}</dd>
      </dl>
      {r.tools.length > 0 && (
        <ol className="tools">
          {r.tools.map((t, i) => (
            <li key={i}>
              <span className="mono">{t.nombre}</span>
              <small>
                {t.estado}
                {t.duracion_ms != null ? ` · ${Math.round(t.duracion_ms)} ms` : ""}
              </small>
              <code>{JSON.stringify(t.argumentos)}</code>
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}
