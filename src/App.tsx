import { useEffect, useState } from "react";
import { Asistente } from "./components/asistente/Asistente";
import { BarraSuperior } from "./components/BarraSuperior";
import { Bienvenida } from "./components/Bienvenida";
import { Cartera } from "./components/cartera/Cartera";
import { NuevoClienteDialogo } from "./components/cartera/NuevoClienteDialogo";
import { FichaCliente } from "./components/ficha/FichaCliente";
import { useChat } from "./hooks/useChat";
import { useClientes } from "./hooks/useClientes";
import { useHealth } from "./hooks/useHealth";
import { usePreferencia } from "./hooks/usePreferencia";
import { fecha } from "./lib/formato";

export type VistaMovil = "cartera" | "ficha" | "copiloto";

/** Escritorio del asesor pyme: Mi cartera · Ficha del cliente · Copiloto. */
export default function App() {
  const chat = useChat();
  const clientes = useClientes();
  const { salud, error: errorSalud, verificar } = useHealth();
  const [tecnico, setTecnico] = usePreferencia("copiloto.vistaTecnica", false);
  const [oscuro, setOscuro] = usePreferencia("copiloto.temaOscuro", false);
  const [dialogo, setDialogo] = useState(false);
  const [evaluandoRuc, setEvaluandoRuc] = useState<string | null>(null);
  const [vistaMovil, setVistaMovil] = useState<VistaMovil>("ficha");

  useEffect(() => {
    document.documentElement.dataset.tema = oscuro ? "oscuro" : "claro";
  }, [oscuro]);

  const { cliente } = clientes;
  const rucAprobacion = String(chat.aprobacionPendiente?.argumentos.ruc ?? "");
  const aprobacionEnFicha = !!cliente && rucAprobacion === cliente.ruc;

  const seleccionar = (ruc: string | null) => {
    clientes.setSeleccionado(ruc);
    setVistaMovil("ficha");
  };

  const evaluar = (fechaIso: string, plazo: number) => {
    if (!cliente) return;
    setEvaluandoRuc(cliente.ruc);
    chat.enviar(
      `Evalúa la oferta del cliente ${cliente.razon_social} con RUC ${cliente.ruc} con fecha de evaluación ${fecha(fechaIso)} y plazo de ${plazo} meses.`,
    );
  };

  const resolver = (id: string, aprobado: boolean, comentario?: string) => {
    if (rucAprobacion) setEvaluandoRuc(rucAprobacion);
    chat.resolver(id, aprobado, comentario);
  };

  return (
    <div className="app" data-vista={vistaMovil}>
      <BarraSuperior
        salud={salud}
        errorSalud={errorSalud}
        verificar={verificar}
        tecnico={tecnico}
        setTecnico={setTecnico}
        oscuro={oscuro}
        setOscuro={setOscuro}
      />

      <nav className="navegacion-movil" aria-label="Secciones">
        {(["cartera", "ficha", "copiloto"] as const).map((v) => (
          <button key={v} className={vistaMovil === v ? "activa" : ""} onClick={() => setVistaMovil(v)}>
            {v === "cartera" ? "Mi cartera" : v === "ficha" ? "Cliente" : "Copiloto"}
          </button>
        ))}
      </nav>

      <div className="escritorio">
        <Cartera
          clientes={clientes.clientes}
          seleccionado={clientes.seleccionado}
          propuestas={chat.propuestas}
          onSeleccionar={seleccionar}
          onNuevo={() => setDialogo(true)}
        />

        <main className="centro">
          {clientes.error && !dialogo && (
            <p className="aviso aviso-alerta" role="alert">
              {clientes.error}
            </p>
          )}
          {cliente ? (
            <>
              <button className="btn btn-texto volver" onClick={() => seleccionar(null)}>
                ← Volver al inicio
              </button>
              <FichaCliente
                key={cliente.ruc}
                cliente={cliente}
                facturas={clientes.facturas}
                cargas={clientes.cargas}
                ocupado={clientes.ocupado}
                tecnico={tecnico}
                propuesta={chat.propuestas[cliente.ruc]}
                aprobacion={aprobacionEnFicha ? chat.aprobacionPendiente : null}
                evaluando={chat.cargando && evaluandoRuc === cliente.ruc}
                onSubir={clientes.subir}
                onEvaluar={evaluar}
                onResolver={resolver}
              />
            </>
          ) : (
            <Bienvenida clientes={clientes.clientes} propuestas={chat.propuestas} onNuevo={() => setDialogo(true)} onSeleccionar={seleccionar} />
          )}
        </main>

        <Asistente
          mensajes={chat.mensajes}
          cargando={chat.cargando}
          cliente={cliente}
          aprobacion={chat.aprobacionPendiente}
          aprobacionEnFicha={aprobacionEnFicha}
          tecnico={tecnico}
          onEnviar={chat.enviar}
          onResolver={resolver}
          onNueva={chat.nuevaConversacion}
        />
      </div>

      <NuevoClienteDialogo
        abierto={dialogo}
        ocupado={clientes.ocupado}
        error={clientes.error}
        onCerrar={() => setDialogo(false)}
        onRegistrar={clientes.registrar}
      />
    </div>
  );
}
