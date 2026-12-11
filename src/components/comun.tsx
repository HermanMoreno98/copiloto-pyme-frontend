// Piezas visuales compartidas: insignias, íconos y texto con formato ligero.
import type { ReactNode } from "react";
import type { Tono } from "../lib/formato";

export function Insignia({ tono = "neutral", children, titulo }: { tono?: Tono; children: ReactNode; titulo?: string }) {
  return (
    <span className={`insignia insignia-${tono}`} title={titulo}>
      {children}
    </span>
  );
}

const TRAZOS: Record<string, string> = {
  cartera: "M4 7h16v12H4zM9 7V5h6v2",
  documento: "M7 3h7l4 4v14H7zM14 3v4h4M9.5 12h5M9.5 16h5",
  calculo: "M6 3h12v18H6zM9 7h6M9 11h1M12 11h1M15 11h0M9 15h1M12 15h1M9 18h4",
  check: "M5 12.5l4.5 4.5L19 7.5",
  alerta: "M12 4l9 16H3zM12 10v4M12 17h.01",
  chat: "M4 5h16v11H9l-5 4z",
  mas: "M12 5v14M5 12h14",
  buscar: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM20 20l-4.8-4.8",
  subir: "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4",
  enviar: "M4 12l16-8-6 16-2.5-6.5z",
  cerrar: "M6 6l12 12M18 6L6 18",
  luna: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z",
  sol: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  codigo: "M8 8l-4 4 4 4M16 8l4 4-4 4",
  escudo: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z",
  libro: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM19 19v2H6",
  reiniciar: "M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4",
};

export function Icono({ nombre, tamano = 18 }: { nombre: keyof typeof TRAZOS | string; tamano?: number }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={TRAZOS[nombre] ?? ""} />
    </svg>
  );
}

/** Negritas **así** dentro de una línea. */
function enLinea(texto: string) {
  return texto.split(/(\*\*[^*]+\*\*)/g).map((parte, i) =>
    parte.startsWith("**") && parte.endsWith("**") ? <strong key={i}>{parte.slice(2, -2)}</strong> : parte,
  );
}

/** Formato mínimo para las respuestas del Copiloto: párrafos, viñetas, listas numeradas y negritas (sin HTML). */
export function TextoFormateado({ texto }: { texto: string }) {
  const bloques: ReactNode[] = [];
  let lista: { tipo: "ul" | "ol"; items: string[] } | null = null;
  const cerrarLista = () => {
    if (!lista) return;
    const items = lista.items.map((t, i) => <li key={i}>{enLinea(t)}</li>);
    bloques.push(lista.tipo === "ul" ? <ul key={bloques.length}>{items}</ul> : <ol key={bloques.length}>{items}</ol>);
    lista = null;
  };
  for (const cruda of texto.split("\n")) {
    const linea = cruda.trim();
    const vineta = linea.match(/^[-*•]\s+(.*)$/);
    const numero = linea.match(/^\d+[.)]\s+(.*)$/);
    if (vineta || numero) {
      const tipo = vineta ? "ul" : "ol";
      if (lista && lista.tipo !== tipo) cerrarLista();
      lista ??= { tipo, items: [] };
      lista.items.push((vineta ?? numero)![1]);
      continue;
    }
    cerrarLista();
    if (!linea) continue;
    const titulo = linea.match(/^#{1,4}\s+(.*)$/);
    bloques.push(titulo ? <p key={bloques.length} className="subtitulo">{enLinea(titulo[1])}</p> : <p key={bloques.length}>{enLinea(linea)}</p>);
  }
  cerrarLista();
  return <div className="texto-formateado">{bloques}</div>;
}
