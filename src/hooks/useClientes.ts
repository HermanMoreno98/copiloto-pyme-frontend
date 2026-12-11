import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../api/client";
import type { ClienteRequest, ClienteResumen, FacturaCargada } from "../api/types";

export interface ResultadoCarga {
  archivo: string;
  estado: "cargando" | "ok" | "error";
  factura?: FacturaCargada;
  error?: string;
}

const mensajeError = (e: unknown) => (e instanceof ApiError || e instanceof Error ? e.message : String(e));

/** Clientes disponibles, cliente seleccionado, sus facturas y la carga de documentos. */
export function useClientes() {
  const [clientes, setClientes] = useState<ClienteResumen[]>([]);
  const [seleccionado, setSeleccionado] = useState<string | null>(null);
  const [facturas, setFacturas] = useState<FacturaCargada[]>([]);
  const [cargas, setCargas] = useState<ResultadoCarga[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const recargarClientes = useCallback(async () => {
    try {
      setClientes(await api.listarClientes());
      setError(null);
    } catch (e) {
      setError(mensajeError(e));
    }
  }, []);

  const recargarFacturas = useCallback(async (ruc: string) => {
    try {
      setFacturas(await api.listarFacturas(ruc));
    } catch (e) {
      setError(mensajeError(e));
    }
  }, []);

  useEffect(() => {
    recargarClientes();
  }, [recargarClientes]);

  useEffect(() => {
    setCargas([]);
    if (seleccionado) recargarFacturas(seleccionado);
    else setFacturas([]);
  }, [seleccionado, recargarFacturas]);

  const registrar = useCallback(
    async (cliente: ClienteRequest) => {
      setOcupado(true);
      try {
        const nuevo = await api.registrarCliente(cliente);
        await recargarClientes();
        setSeleccionado(nuevo.ruc);
        setError(null);
        return true;
      } catch (e) {
        setError(mensajeError(e));
        return false;
      } finally {
        setOcupado(false);
      }
    },
    [recargarClientes],
  );

  /** Sube los archivos uno por uno (Document Intelligence procesa cada factura) y muestra el resultado de cada uno. */
  const subir = useCallback(
    async (archivos: File[]) => {
      if (!seleccionado || archivos.length === 0) return;
      setOcupado(true);
      setCargas(archivos.map((a) => ({ archivo: a.name, estado: "cargando" })));
      for (const [i, archivo] of archivos.entries()) {
        try {
          const factura = await api.cargarFactura(seleccionado, archivo);
          setCargas((prev) => prev.map((c, j) => (j === i ? { ...c, estado: "ok", factura } : c)));
        } catch (e) {
          setCargas((prev) => prev.map((c, j) => (j === i ? { ...c, estado: "error", error: mensajeError(e) } : c)));
        }
      }
      await Promise.all([recargarFacturas(seleccionado), recargarClientes()]);
      setOcupado(false);
    },
    [seleccionado, recargarFacturas, recargarClientes],
  );

  const cliente = clientes.find((c) => c.ruc === seleccionado) ?? null;
  return { clientes, cliente, seleccionado, setSeleccionado, facturas, cargas, error, ocupado, registrar, subir, recargarClientes };
}
