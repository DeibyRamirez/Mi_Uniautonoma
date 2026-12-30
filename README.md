# Mi Uniautónoma · PWA

Aplicación web progresiva (PWA) de **Mi Uniautónoma** para la Universidad Autónoma del Cauca. En esta etapa está enfocada en el **registro de aspirantes universitarios**: formulario público de inscripción, credenciales asignadas por la Universidad, onboarding para aspirantes y enlaces directos (sin WebView) a servicios institucionales.

> Estado: base funcional con Neon Postgres + Object Storage. El acceso demo fue eliminado.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 + tokens de diseño del prototipo
- pnpm
- WordPress REST API (noticias del portal)
- PWA: manifiesto, service worker propio y página offline
- Vitest + Testing Library

## Inicio rápido

Requisitos: Node.js 20+ y pnpm.

```bash
pnpm install
cp .env.example .env.local   # opcional: los valores por defecto ya funcionan
pnpm dev
```

Abre `http://localhost:3000`. Si el puerto está ocupado (en este equipo lo usa WSL), usa otro:

```bash
pnpm dev -- -p 3100
# o
pnpm build
pnpm start -- -p 3100
```

> El service worker solo se registra en el build de producción (`pnpm build && pnpm start`). En `pnpm dev` no se registra para evitar cachés de desarrollo; por eso, para probar la instalación desde un túnel (por ejemplo VS Code Port Forwarding), reenvía el puerto del servidor de producción (`pnpm start -- -p 3002`) y no el de `next dev`. Para instalar la PWA fuera de `localhost` se necesita HTTPS (el túnel de VS Code lo da).

## Instalar la app en el teléfono

La app es una **PWA**: no hay APK ni tienda; se instala desde el navegador y queda como un icono en la pantalla de inicio.

- **Android:** abre el enlace en **Chrome** (no dentro de WhatsApp, Instagram u otra app) → menú `⋮` → **Instalar aplicación** o **Añadir a pantalla de inicio**.
- **iPhone / iPad:** abre el enlace en **Safari** → **Compartir** → **Añadir a pantalla de inicio** → **Añadir**.
- Si Chrome dispara `beforeinstallprompt`, la app muestra directamente el botón **Instalar ahora**; si no, aparece una guía paso a paso según el dispositivo.
- Hay un botón **Instalar app en mi teléfono** en `/login` y **Instalar Mi Uniautónoma** en `/perfil`.
- Los navegadores integrados de WhatsApp/Instagram/Facebook no permiten instalar PWAs: la guía lo advierte y pide abrir el enlace en Chrome o Safari.

## Registro de aspirantes y acceso

- **Inscripción pública (`/admision`)**: cualquier aspirante diligencia el formulario (datos personales, identificación, nacimiento, contacto, homologación y consentimiento) sin iniciar sesión. Al enviar recibe un número de radicado (`INS-AAAA-XXXXXX`). El acceso está en `/login` → **Unirme a esta familia**.
- **Aspirante Uniautónoma**: ingresa en `/login` con correo y contraseña **asignados por la Universidad** (no hay autorregistro de credenciales). Para crear/entregar credenciales (uso administrativo):
  ```bash
  pnpm crear-usuario --correo persona@correo.com --password "ClaveSegura123" \
    --nombres Ana --apellidos Perez --rol aspirante
  ```
  También se puede pasar la contraseña en `USUARIO_PASSWORD` para no dejarla en el historial.
- **Comunidad institucional**: **Continuar con Google** (OIDC con dominio `@uniautonoma.edu.co`). Los roles se leen de `usuarios_roles` en base de datos.
- **Onboarding**: solo los usuarios con rol `aspirante` (que no sean `estudiante`) ven en **Hoy** la guía animada “¿Quieres ser parte de esta familia?”. Se abre automáticamente la primera vez por cuenta (`usuarios.onboarding_aspirante_visto_en`) y queda un botón persistente **Guía de inscripción** para reabrirla. Un estudiante no ve el onboarding.
- La sesión es una cookie `HttpOnly` cifrada (`miu_session`). La antigua cookie demo `miu_demo_session` ya no se acepta.
- El service worker no cachea páginas HTML para no mezclar vistas entre usuarios del mismo dispositivo.

## Panel de admisiones (`/admisiones`)

- Acceso solo para usuarios con rol `admisiones`, `admin` o `superadmin`. El rol se **revalida contra la base de datos** en cada página y en cada Server Action (no se confía únicamente en el JWT).
- Crear un usuario de admisiones:
  ```bash
  pnpm crear-usuario --correo admisiones@uniautonoma.edu.co --password "..." \
    --nombres ... --apellidos ... --rol admisiones
  ```
  Al iniciar sesión con esas credenciales, el sistema redirige automáticamente a `/admisiones`.
- Incluye listado con estadísticas, búsqueda (radicado, nombre, documento o correo) y filtros por estado, programa, nivel y homologación; detalle completo de cada inscripción; y formulario de revisión para cambiar estado (`en_revision`, `aprobada`, `rechazada`) con observaciones.
- Cada cambio de estado guarda `revisado_por`, `revisado_en`, `observaciones_revision` y un registro en `auditoria`.
- Búsquedas con Drizzle parametrizado y comodines LIKE escapados; validación Zod en servidor; rate limit en login (por IP y por correo), en el formulario público y en las acciones de revisión.

## Correos (Resend) y pago de inscripción

- Al enviar una inscripción se encola un correo en `correos_salientes` (patrón outbox, en la misma transacción que la inscripción) y se intenta enviar de inmediato con **Resend**. Si falla, queda pendiente para reintento con `pnpm correos:procesar` o con el cron diario `/api/cron/correos` de `vercel.json` (plan Hobby de Vercel permite una ejecución al día).
- Variables necesarias: `CORREO_CANAL=resend`, `RESEND_API_KEY`, `CORREO_DESDE` (remitente con dominio verificado en Resend; también se acepta el alias `EMAIL_FROM`) y opcional `EMAIL_REPLY_TO`. Si no están configuradas, los correos quedan pendientes en la tabla; no se pierden.
- La cola guarda solo la referencia (`inscripcionId`) y el radicado; el contenido del correo se arma al enviar consultando la inscripción en la BD. La plantilla de confirmación incluye **todos los datos del formulario** (programa, modalidad, datos personales, expedición, nacimiento, contacto y dirección), homologación, autorización, valor de inscripción, cuenta de pago y requisitos. La configuración oficial vive en `src/lib/admision/config.ts`: **$52.500 M/Cte**, Banco de Occidente cuenta de ahorros **04187381-1**, requisitos (documento ampliado, ICFES, diploma de bachiller, foto 3×4, recibo de consignación) y enlace a preguntas frecuentes.
- En el detalle de cada inscripción del panel `/admisiones/[id]` se muestra el estado del correo (pendiente, enviado o error) y existe la acción **Reenviar correo** (con rate limit y registro en auditoría) para re-encolarlo.
- **Pago con Wompi**: el correo de inscripción, la pantalla de éxito y el detalle de admisiones incluyen el botón/link de pago de Wompi. El link se configura solo en el backend con `WOMPI_PAYMENT_URL` (solo se acepta `https://*.wompi.co`; por defecto el link de pruebas `https://checkout.wompi.co/l/VPOS_3m7ivJ`) y el precio con `INSCRIPCION_MONTO` (COP, por defecto 52500). El formulario nunca envía precio ni link; la pantalla recibe estos datos desde el servidor. La confirmación automática del pago (webhook/transacción, validando monto y moneda) y la carga de documentos para matrícula quedan para la siguiente fase.

## Pantallas implementadas

| Prototipo Figma | Ruta | Estado |
|---|---|---|
| 01 Login | `/login` | Réplica visual; acceso demo con correo institucional y Google deshabilitado. |
| 02 Hoy / Mi Día | `/` | Tarjeta principal de admisiones, onboarding de aspirante (solo rol `aspirante`), Evaluación Docente, Carnet, Servicios, Accesos rápidos y **carrusel de Noticias** desde WordPress. |
| 03 Carnet digital | `/carnet` | Módulo visible “Próximamente” mientras la Universidad define el sistema oficial del carnet. |
| 04 Mapa / ¿Dónde es mi clase? | `/mapa` | Mapa interno de la sede (sin Google Maps ni costo de API): 6 pisos, 69 espacios, ruta paso a paso con escaleras y llegada, plano con zoom/arrastre y enlaces profundos `?origen=&destino=`. Pestaña propia en la navegación. |
| 05 Servicios | `/servicios` | Directorio con búsqueda, pestañas Todos/Bienestar y tarjetas de servicios. Activos: Moodle, NOVA, Biblioteca y Evadocente; el resto “Próximamente”. |
| 06 Trámites | `/tramites` | Accesos a NOVA: PQRS, Mesa de ayuda y “Nueva solicitud”. Pestaña Historial con estado vacío honesto (la API de NOVA aún no existe). |
| 07 Evaluación Docente | `/evaluacion` | Tarjeta y enlace a Evadocente. Badge “Ventana por confirmar”. No almacena respuestas. |
| 08 WebView | `/servicio/[slug]` | Reemplazada por una pantalla de salida: muestra el dominio oficial y abre el sistema en pestaña nueva (`moodle`, `nova`, `biblioteca`). No hay WebView ni iframe. |
| — (admisiones) | `/admision` | Formulario público de inscripción de aspirantes con validación servidor, radicado y consentimiento de datos. |
| — (nav inferior) | `/bienestar`, `/perfil` | Bienestar como módulo en preparación; Perfil con sesión demo, instalar PWA y cerrar sesión. |

## Enlaces y configuración

Todos los enlaces están en `src/lib/links.ts` y se pueden cambiar por variables de entorno (ver `.env.example`):

| Variable | Valor por defecto | Uso |
|---|---|---|
| `NEXT_PUBLIC_NOVA_URL` | `https://nova.uniautonoma.edu.co/` | NOVA. |
| `NEXT_PUBLIC_NOVA_PQRS_URL` | `https://nova.uniautonoma.edu.co/pqrs` | PQRS (Trámites / Nueva solicitud). |
| `NEXT_PUBLIC_NOVA_HELPDESK_URL` | `https://nova.uniautonoma.edu.co/dashboard` | Mesa de ayuda. |
| `NEXT_PUBLIC_MOODLE_URL` | `https://moodle.uniautonoma.edu.co/login/index.php` | Moodle actual. |
| `NEXT_PUBLIC_EVADOCENTE_URL` | `https://nova.uniautonoma.edu.co/Evadocente-app/login` | Evadocente. |
| `WORDPRESS_API_URL` | `https://portal.uniautonoma.edu.co/wp-json/wp/v2/posts` | Feed de noticias (se consulta en el servidor). |

Las noticias se piden al servidor con `_embed=1&per_page=6` y se revalidan cada 5 minutos; los enlaces abren la nota original en el portal con `target="_blank"` y `rel="noopener noreferrer"`.

## Neon (Postgres + Object Storage)

La base de admisión usa el proyecto **mi_uniautonoma_pwa** en Neon (rama `production`, región `aws-us-east-2`):

- **Lakebase Postgres** (`DATABASE_URL` pooled para la app; `DATABASE_URL_UNPOOLED` para migraciones) con Drizzle ORM (`src/lib/db/schema.ts`).
- **Neon Object Storage**: bucket privado `uploads` (declarado en `neon.ts`) para documentos. El código guarda la clave del objeto en Postgres y sirve descargas firmadas de corta duración (`src/lib/storage.ts`).
- `GET /api/health` reporta `database` y `objectStorage` además de las dependencias existentes.

El CLI de Neon deja las credenciales en `.env.local` (ignorado por git):

```bash
neon deploy          # provisiona lo declarado en neon.ts y descarga las variables
pnpm db:generate     # genera una migración tras cambiar el esquema
pnpm db:migrate      # aplica migraciones (usa DATABASE_URL_UNPOOLED)
pnpm verify:neon     # prueba INSERT/SELECT y PUT/GET/URL firmada/DELETE y limpia
pnpm db:seed         # catálogos idempotentes: roles y tipos de pago
```

Tablas principales: `roles`, `usuarios`, `usuarios_roles`, `departamentos`, `municipios`, `programas`, `programas_modalidades`, `periodos_academicos`, `cursos` (con `programa_id` obligatorio), `secciones_curso`, `horarios`, `estudiantes`, `matriculas`, `matriculas_cursos`, `inscripciones`, `documentos`, `tipos_pago`, `tarifas_pago`, `pagos`, `pagos_eventos`, `sincronizacion_ofertas` y `auditoria` (ver `src/lib/db/schema.ts` y migraciones en `drizzle/`).

## Oferta académica (API → Postgres) y DIVIPOLA

- **La app nunca consulta la API de programas en una petición de usuario.** La oferta se sincroniza a Postgres y `/admision` lee solo de `programas` + `programas_modalidades`.
- **Sincronización idempotente** (`src/lib/oferta/sync.ts`): valida el contrato con Zod, normaliza, calcula hash por carrera y hash del payload, hace upsert en transacción con advisory lock, desactiva (`activo_api=false`) los programas que desaparecen y registra cada corrida en `sincronizacion_ofertas`.
- **Ejecución**:
  - Manual: `pnpm sync:programas`.
  - Endpoint protegido: `GET`/`POST /api/cron/oferta` con `Authorization: Bearer <PROGRAMAS_SYNC_SECRET>` (o `CRON_SECRET`). Sin secreto o con token inválido responde 401/503.
  - `vercel.json` agenda el cron una vez al día (`0 5 * * *`, 00:00 hora Colombia), compatible con el plan Hobby de Vercel. En otro hosting, programa ese endpoint a diario.
- **Variables**: `PROGRAMAS_API_URL` (por defecto `https://api-programas-cuac.vercel.app/carreras`), `PROGRAMAS_SYNC_SECRET`, `PROGRAMAS_SYNC_TTL_HOURS=24`. `/api/health` reporta `programasOferta`.
- **Datos**: la API trae 25 programas (14 pregrados y 11 posgrados, versión `2026-2`). El nivel `educacion_continua` está en el enum y en la UI, pero la pestaña solo aparece si hay programas de ese nivel; hoy la API no los incluye.
- **Imágenes**: se guardan `imagen` e `imagenR` tal como llegan de la API. Si existe `public/Carreras/<imagenR>`, se muestra localmente; si no, se usa un ícono de reemplazo (no se muestran enlaces roscos a `localhost`).
- **Municipios y departamentos**: catálogo DIVIPOLA de Datos Abiertos Colombia (`src/data/divipola.json`: 33 departamentos y 1122 municipios). `pnpm db:seed` los carga/actualiza; el formulario usa selects agrupados por departamento para evitar errores de ortografía.
- **Formulario `/admision`**: campos de la sección de admisiones (ARIA): programa y modalidad, documento y tipo, fechas de nacimiento/expedición, nombres y apellidos separados, municipios de nacimiento/expedición/residencia, sexo biológico, género, dirección, celulares, parentesco, correo y confirmación, homologación y autorización de datos/términos.

### Cómo se abren los sistemas externos

La PWA **no usa WebView ni iframes**: Moodle, NOVA, Biblioteca y Evadocente se abren en una pestaña nueva del navegador con su dominio oficial visible. Es la decisión acordada con TI (deep links hacia sistemas oficiales) y evita romper logins, cookies o cabeceras de seguridad de los portales institucionales. Moodle, NOVA y Biblioteca pasan por una pantalla de salida (`/servicio/[slug]`) que muestra el dominio y el botón **Abrir**; PQRS, Mesa de ayuda y Evadocente abren el enlace directo en pestaña nueva. **DataSAE fue retirado de la app por decisión de la Universidad.**

## Mapa interno de la sede

- Motor y datos en `src/lib/campus-map/` (`data.ts` con pisos, salones, pasillos y escaleras; `routing.ts` con el grafo, Dijkstra e indicaciones). Sin dependencias externas ni peticiones de red.
- Ruta `/mapa`: selectores de origen y destino agrupados por piso, plano SVG con pestañas de piso, zoom, arrastre y marcadores A/B, e indicaciones paso a paso con llegada explícita.
- Enlaces profundos con slugs estables: `/mapa?origen=p1-recepcion&destino=p2-salon-201`. También se aceptan los identificadores antiguos del HTML (`1-Recepción`, `2-Salón 201`).
- **Datos preliminares:** los nombres/ubicaciones marcados con `pending: true` (oficinas repetidas, nombres truncados) y las 6 conexiones de escaleras heredadas del HTML original están por confirmar en la sede. Hasta validarlos, la pantalla muestra el aviso correspondiente.
- El HTML original `data_infraestructura/mapa-sede.html` se conserva como referencia; la app no lo incrusta.
- La interfaz es responsive: en móvil conserva el diseño de app con navegación inferior; en escritorio (≥1024 px) usa barra lateral fija, contenido más amplio y el mapa en dos columnas.

## PWA

- `src/app/manifest.ts`: nombre, colores, iconos (192, 512, maskable), `display: standalone` y orientación libre (`any`) para aprovechar escritorio y tablet.
- `public/sw.js`: precarga `/offline`, manifest e iconos; navegación red-primero con fallback offline; caché de estáticos e imágenes (`VERSION = miu-pwa-v2`).
- `public/icons/`: iconos generados con la paleta del prototipo.
- `public/images/logo-uniautonoma-white.png`: logo oficial en blanco sobre transparente, obtenido de `Referencias/UI/Recurso 5.png`; se usa en Login (esquina superior derecha) y en la tarjeta de Carnet (centro inferior), como en el prototipo.
- `src/components/pwa/PwaInstall.tsx`: detección de Android/iOS/escritorio, aviso de navegador integrado, `beforeinstallprompt` y guía paso a paso (Login y Perfil).
- `src/app/offline/page.tsx`: pantalla sin conexión.

Para probar la PWA: `pnpm build && pnpm start -- -p 3100`, abrir en Chrome/Edge y verificar en DevTools → Application → Manifest / Service Workers.

## Calidad

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Pruebas actuales (Vitest): registro de enlaces, mapeo de noticias WordPress, hash/verificación de contraseñas, rate limiting, validación del formulario de inscripción, tarjeta de noticia, origen público detrás de túnel, motor del mapa y vista del mapa.

## Fuera de alcance por ahora

- Mapas externos (Google Maps u otros) y verificación en campo de la planta física; el mapa interno usa datos preliminares por confirmar.
- Google OAuth real y JWT de NOVA.
- Notas, horario y carnet con foto o QR nativos (la Universidad definirá el sistema académico que los gestione).
- Estados reales de trámites (API a medida de NOVA pendiente).
- Biblioteca, LEO IA, Correo y PSE activos (quedan como “Próximamente”).
- Apertura de torniquetes, WebViews y tiendas de aplicaciones.

## Referencias

- Prototipo Figma: <https://www.figma.com/design/DjFLrXws51NZLMMd1rnMsj/Mi-Uniautonoma---Prototipo-baja-fidelidad>
- Informe de validación con TI y matriz de viabilidad v2.0: `../Informe_Validacion_TI_y_Matriz_Viabilidad_Mi_Uniautonoma_v1.pdf`
- Guía de reunión con TI (carnet digital): `../Guia_Reunion_TI_Carnet_Digital_y_Datos_Mi_Uniautonoma_v1.pdf`
- Paleta del prototipo: morado `#3B1E8A`, naranja `#F2542D`, blanco `#FFFFFF`; fondos lavanda `#F7F4FB` / `#F4EFFA` y durazno `#FFF0EA`.
