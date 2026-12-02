<h1 align="center">PediBot · API</h1>

<p align="center">
  Bot de WhatsApp que toma pedidos en lenguaje natural con IA, arma el carrito, genera el ticket en PDF y envía recordatorios de compra.
</p>

<p align="center">
  <img alt="CI" src="https://github.com/ivanocdev/chatbot-api-demo/actions/workflows/ci.yml/badge.svg" />
  <img alt="Node" src="https://img.shields.io/badge/Node-22-339933" />
  <img alt="WhatsApp Cloud API" src="https://img.shields.io/badge/WhatsApp-Cloud%20API-25d366" />
  <img alt="Docker" src="https://img.shields.io/badge/Docker-ready-2496ed" />
</p>

## ¿Qué hace?

Los clientes de una distribuidora (tiendas, cafeterías, escuelas) hacen sus pedidos escribiendo por WhatsApp como le escribirían a una persona:

> *"me mandas 2 paquetes de néctar chico de mango y 1 de guayaba"*

El bot:

1. **Entiende el pedido con IA** (Llama 3.3 vía Groq) usando el catálogo real: productos, sabores, presentaciones y precios.
2. **Pregunta lo que falte** ("¿de qué sabor?") en vez de adivinar.
3. **Arma el carrito**, muestra el total y pide confirmación.
4. **Genera el ticket en PDF**, lo guarda y se lo envía al cliente.
5. **Recuerda a cada cliente** cuándo le toca volver a pedir (semanal, quincenal o mensual) con una plantilla aprobada por Meta.

Todo queda en la misma base que usa el [panel web](https://github.com/ivanocdev/chatbot-demo), donde el equipo ve las conversaciones en vivo y puede intervenir.

## Arquitectura

```mermaid
flowchart LR
  C[Cliente en WhatsApp] <-->|webhook| M[Meta Cloud API]
  M <--> B[PediBot API<br/>Node + BuilderBot]
  B -->|entiende el pedido| G[Groq · Llama 3.3]
  B <-->|productos, carrito, chats| S[(Supabase<br/>Postgres + Storage)]
  P[Panel web] <-->|Realtime| S
  P -->|enviar mensaje / bloquear<br/>JWT del panel| B
  J[Job diario] -->|recordatorios| B
```

```
src/
├── app.js              # Arranque: valida env, crea el bot y expone la API REST
├── config/             # Variables de entorno validadas, plantillas de Meta
├── flows/              # Conversación: bienvenida, pedido, asistente con IA
├── http/middleware.js  # CORS y autenticación de los endpoints
├── jobs/               # Recordatorios diarios (cron)
├── services/           # Supabase, IA, Meta, PDF de tickets, recordatorios
└── utils/              # Parser de la respuesta de la IA, fechas, bloqueo
test/                   # Tests unitarios (Vitest)
```

**Decisiones importantes**

- **La IA propone y el código decide.** El modelo responde en texto y agrega bloques `{"items": [...]}` con lo que entendió. `utils/order-parser.js` los extrae y valida, y el carrito solo se modifica con productos y sabores que existen en la base. Si el modelo está pidiendo aclaración, no se toca el carrito.
- **Endpoints protegidos.** Enviar mensajes, bloquear usuarios y disparar recordatorios requiere la sesión de un admin del panel (JWT de Supabase verificado en el servidor) o una API key para procesos internos. Solo los orígenes de `CORS_ORIGINS` pueden llamar desde el navegador.
- **La llave de servicio nunca sale del servidor.** El panel solo usa la llave pública; lo que requiere privilegios (como escribir por WhatsApp) pasa por esta API.
- **Recordatorios tolerantes a fallas.** Si el job no corre un día, el recordatorio sale al día siguiente y la próxima fecha se recalcula sin enviar duplicados.
- **Falla rápido.** Si falta una variable de entorno, el servidor no arranca y dice exactamente cuál falta.

## API

| Método | Ruta | Auth | Descripción |
| --- | --- | --- | --- |
| GET | `/api/health` | — | Estado del servidor |
| POST | `/webhook` | Meta | Mensajes entrantes de WhatsApp |
| POST | `/api/send-message` | Admin | Envía un mensaje a un cliente desde el panel |
| POST | `/api/user/:userId/block` | Admin | Bloquea o desbloquea a un cliente |
| POST | `/api/reminders/run` | Admin / API key | Ejecuta los recordatorios del día |
| POST | `/api/reminders/send-manual` | Admin | Envía un recordatorio a un cliente |
| POST | `/api/send-reminder-template` | Admin | Prueba la plantilla de recordatorio |

## Correr el proyecto

Requisitos: Node 22, un proyecto de Supabase, una app de WhatsApp Cloud API y una API key de Groq.

```bash
cp .env.example .env   # llena las variables
npm install
npm run dev            # http://localhost:3000
npm test
npm run lint
```

Con Docker:

```bash
docker build -t pedibot-api .
docker run --env-file .env -p 3000:3000 pedibot-api
```

> Para probar la experiencia sin configurar WhatsApp, abre la demo del [panel](https://github.com/ivanocdev/chatbot-demo): trae conversaciones de ejemplo generadas con este flujo.

## Autor

**Angel Iván Ortega Chavarría** · [ivx](https://github.com/ivanocdev)
