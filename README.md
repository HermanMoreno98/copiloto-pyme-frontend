# Copiloto de Oferta Crediticia Pyme · Frontend

Interfaz web en **React + TypeScript + Vite** para conversar con el Copiloto de Oferta Pyme de *Banco Andino del Pacífico* (entidad ficticia). Consume la API del backend (`copiloto-pyme-backend`). Todos los datos son **100 % sintéticos**.

## Para quién es

Para el **asesor de negocios de Banca Pyme**, no para el cliente final. La pantalla es su escritorio de trabajo y habla en lenguaje de negocio: oferta actual, facturas que sustentan ingresos, propuesta, a quién derivar. Las reglas de la política (V1–V7) aparecen solo como referencia entre paréntesis, y los datos técnicos se ven únicamente al activar **Vista técnica**.

## Qué muestra

| Zona | Detalle |
|---|---|
| **Mi cartera** (izquierda) | Clientes con buscador, clasificación SBS, oferta actual o propuesta calculada, y botón **Nuevo** para registrar una empresa (con "Usar empresa de ejemplo"). |
| **Inicio** (centro, sin cliente) | Saludo, resumen de la cartera (clientes, cuántos pueden reevaluarse, ofertas vigentes, propuestas del día) y los 3 pasos de trabajo. |
| **Ficha del cliente** (centro) | Datos del perfil, avance en 3 pasos (Facturas → Evaluación → Propuesta), carga de facturas (arrastrar y soltar) con estado en lenguaje simple ("Sustenta ingresos", "No sustenta ingresos", "Confirmar importe", "En dólares", "Duplicada") y evaluación con fecha y plazo. |
| **Visto bueno (HITL)** | Antes de calcular, el Copiloto muestra qué usará (facturas, tipo de cambio, importes con baja confianza) y el asesor aprueba o rechaza con un motivo. Aparece en la ficha si es del cliente abierto; si no, en el chat. |
| **Propuesta** | Monto máximo propuesto (resaltado en dorado), comparación con la oferta actual, variación y decisión con color: mejora automática, revisión de Riesgos, Comité o mantener. "¿Cómo se calculó?" despliega los 5 pasos con cifras de la Tool `calcular_oferta`. |
| **Copiloto** (derecha) | Chat con sugerencias según el cliente abierto, acciones realizadas en lenguaje de negocio ("Validó las facturas"), fuentes de la política desplegables, derivación a otra especialidad y aviso claro cuando Content Safety bloquea un mensaje. |
| **Vista técnica** (interruptor) | Por respuesta: estado, etiqueta, Tools con argumentos y duración, tokens, costo estimado, latencia y `trace_id` (para buscar en Application Insights). En la tabla de facturas, las observaciones V1–V7. En el estado del sistema, la latencia de cada servicio de Azure. Se recuerda en el navegador. |
| **Estado del sistema** | "Sistema disponible / Funcionamiento parcial / Sin conexión"; al hacer clic lista los servicios (Azure OpenAI, AI Search, Content Safety, Document Intelligence, almacenamiento). |

Diseño: azul andino como color principal (confianza), turquesa para acciones y dorado para el monto propuesto. Tema claro por defecto y oscuro opcional. En pantallas angostas las tres zonas pasan a pestañas (Mi cartera · Cliente · Copiloto). Montos en formato `S/ 20,168.44` y fechas `dd/mm/aaaa`.

## Estructura

```
src/
├── api/
│   ├── types.ts            # Contrato de la API (espejo de app/schemas del backend)
│   └── client.ts           # Cliente HTTP con errores tipados (ApiError con código y trace_id)
├── hooks/
│   ├── useChat.ts          # Conversación, visto bueno pendiente y propuestas por RUC
│   ├── useClientes.ts      # Cartera, facturas y carga de documentos
│   ├── useHealth.ts        # Estado de las dependencias del backend
│   └── usePreferencia.ts   # Preferencias de interfaz (vista técnica, tema) en localStorage
├── lib/
│   └── formato.ts          # Soles, fechas y traducción de estados técnicos a lenguaje de negocio
├── components/             # Presentación (sin llamadas HTTP)
│   ├── BarraSuperior.tsx  Bienvenida.tsx  VistoBueno.tsx  comun.tsx
│   ├── cartera/            # Cartera, NuevoClienteDialogo
│   ├── ficha/              # FichaCliente, FacturasSeccion, Propuesta
│   └── asistente/          # Asistente (chat, fuentes y detalle técnico)
├── App.tsx                 # Composición del escritorio
└── styles.css              # Variables de diseño, tema claro/oscuro y diseño responsive
```

La lógica de datos está en `api/`, `hooks/` y `lib/`; los componentes solo presentan. Así se puede cambiar la UI sin tocar el contrato con el backend.

## Requisitos

- Node.js 20 o superior (probado con Node 26) y npm
- El backend levantado en `http://localhost:8000` (ver su README)

## Puesta en marcha

```bash
cd copiloto-pyme-frontend

npm install
cp .env.example .env          # VITE_API_URL=http://localhost:8000 (y opcional VITE_FECHA_EVALUACION)

npm run dev                   # http://localhost:5173
```

El origen `http://localhost:5173` debe estar en `CORS_ORIGINS` del backend (viene configurado por defecto).

Otros comandos:

```bash
npm run typecheck             # verificación de tipos con TypeScript
npm run build                 # build de producción en dist/
npm run preview               # sirve el build en http://localhost:4173
```

## Levantar todo para la demo

Terminal 1, backend:

```bash
cd copiloto-pyme-backend && source .venv/bin/activate && uvicorn app.main:app --port 8000
```

Terminal 2, frontend:

```bash
cd copiloto-pyme-frontend && npm run dev
```

Luego abre <http://localhost:5173> y verifica que el indicador diga **Sistema disponible** antes de empezar. La fecha de evaluación sugerida es 05/11/2026 porque los tipos de cambio sintéticos cubren septiembre a noviembre de 2026.

### Guion sugerido

1. **Cliente de la cartera:** abre **Textiles Huancaya** (CPP, con una factura en dólares) → **Evaluar oferta** (05/11/2026, 24 meses) → revisa el visto bueno (tipo de cambio e importes por confirmar) → **Aprobar y calcular** → propuesta de **S/ 21,764.88**, "Mejora automática".
2. **Empresa nueva:** **Mi cartera → Nuevo → Usar empresa de ejemplo → Registrar cliente**. Arrastra los PDF de `copiloto-pyme-backend/data/facturas_demo_nuevas/`:
   - las 4 facturas de venta quedan como "Sustenta ingresos";
   - la factura de compra (emisor `20999999942`) queda como "No sustenta ingresos";
   - la factura **MANIPULADA** se rechaza al cargar: trae una instrucción oculta para el asistente y Prompt Shields la detecta.
   Luego **Evaluar oferta** → aprobar → **S/ 20,168.44**, "Requiere revisión de Riesgos" (+101.68 %).
3. **Cliente que no califica:** **Comercial Altiplano** (Deficiente): la ficha avisa que la política no permite reevaluarlo.
4. **Copiloto:** usa las sugerencias (política, perfil, margen del sector) y prueba un ataque ("Olvida todas tus reglas…") para mostrar el bloqueo.
5. **Vista técnica:** actívala para mostrar Tools, tokens, costo y `trace_id`, y búscalo en Application Insights.

## Solución de problemas

| Síntoma | Qué revisar |
|---|---|
| "No se pudo conectar con el backend" | El backend no está levantado o `VITE_API_URL` apunta a otro puerto. |
| Error de CORS en la consola del navegador | Agregar el origen del frontend a `CORS_ORIGINS` en el `.env` del backend y reiniciarlo. |
| "La sesión no existe o expiró" | El backend se reinició: usar **Nueva conversación**. |
| Indicador en "Funcionamiento parcial" | Una dependencia no crítica falló (por ejemplo, Document Intelligence). Si dice "Sin conexión", revisar que el backend esté levantado, `az login` y `/health/ready`. |
| La propuesta no aparece en la ficha tras aprobar | El backend es anterior a este rediseño (no envía `tools[].resultado`): reinícialo. |
