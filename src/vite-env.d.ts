/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /** Fecha de evaluación sugerida (AAAA-MM-DD). */
  readonly VITE_FECHA_EVALUACION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
