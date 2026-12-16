# Mi Uniautónoma · PWA

Base de la aplicación web progresiva (PWA) de **Mi Uniautónoma** para la Universidad Autónoma del Cauca. Implementa las pantallas del prototipo de baja fidelidad de Figma, el acceso de demostración y los enlaces directos (sin WebView) a los sistemas oficiales.

> Estado: base funcional para la reunión con TI. No contiene datos académicos reales ni credenciales productivas.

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

## Acceso de demostración

- En `/login` escribe cualquier correo `@uniautonoma.edu.co` (viene precargado `estudiante@uniautonoma.edu.co`) y pulsa **Entrar**. No hay contraseña.
- El botón **Continuar con Google** queda visible pero deshabilitado (“Próximamente”): el acceso con Google institucional / JWT de NOVA se conecta cuando TI entregue la documentación y los usuarios de prueba.
- La sesión es una cookie `HttpOnly` (`miu_demo_session`) con datos mínimos derivados del correo. No contiene datos académicos.
- Al conectar NOVA se reemplazan `src/app/api/auth/*`, `src/lib/session.ts`, `src/lib/auth.ts` y la validación de `src/proxy.ts`. Las pantallas no cambian.

## Pantallas implementadas

| Prototipo Figma | Ruta | Estado |
|---|---|---|
| 01 Login | `/login` | Réplica visual; acceso demo con correo institucional y Google deshabilitado. |
| 02 Hoy / Mi Día | `/` | Tarjeta principal con CTA a DataSAE, Evaluación Docente, Carnet, Servicios, Accesos rápidos y **carrusel de Noticias** (una tarjeta a la vez, swipe, flechas, indicadores y avance automático pausable) desde WordPress. |
| 03 Carnet digital | `/carnet` | Pantalla puente al carnet oficial en DataSAE. Sin foto ni QR propios (el carnet real vive en DataSAE; el torniquete usa RFID). |
| 04 Mapa / ¿Dónde es mi clase? | `/mapa` | Mapa interno de la sede (sin Google Maps ni costo de API): 6 pisos, 69 espacios, ruta paso a paso con escaleras y llegada, plano con zoom/arrastre y enlaces profundos `?origen=&destino=`. Pestaña propia en la navegación. |
| 05 Servicios | `/servicios` | Directorio con búsqueda, pestañas Todos/Bienestar y tarjetas de servicios. Activos: Moodle, Autoservicio/DataSAE, NOVA y Evadocente; el resto “Próximamente”. |
| 06 Trámites | `/tramites` | Accesos a NOVA: PQRS, Mesa de ayuda y “Nueva solicitud”. Pestaña Historial con estado vacío honesto (la API de NOVA aún no existe). |
| 07 Evaluación Docente | `/evaluacion` | Tarjeta y enlace a Evadocente. Badge “Ventana por confirmar”. No almacena respuestas. |
| 08 WebView | `/servicio/[slug]` | Reemplazada por una pantalla de salida: muestra el dominio oficial y abre el sistema en pestaña nueva (`moodle`, `datasae`, `nova`). No hay WebView ni iframe. |
| — (nav inferior) | `/bienestar`, `/perfil` | Bienestar como módulo en preparación; Perfil con sesión demo, instalar PWA y cerrar sesión. |

## Enlaces y configuración

Todos los enlaces están en `src/lib/links.ts` y se pueden cambiar por variables de entorno (ver `.env.example`):

| Variable | Valor por defecto | Uso |
|---|---|---|
| `NEXT_PUBLIC_DATASAE_URL` | `https://uniautonomacauca.datasae.co/` | DataSAE (raíz). |
| `NEXT_PUBLIC_DATASAE_CARNET_URL` | vacío (cae a la raíz) | Deep link al carnet cuando TI lo confirme. |
| `NEXT_PUBLIC_NOVA_URL` | `https://nova.uniautonoma.edu.co/` | NOVA. |
| `NEXT_PUBLIC_NOVA_PQRS_URL` | `https://nova.uniautonoma.edu.co/pqrs` | PQRS (Trámites / Nueva solicitud). |
| `NEXT_PUBLIC_NOVA_HELPDESK_URL` | `https://nova.uniautonoma.edu.co/dashboard` | Mesa de ayuda. |
| `NEXT_PUBLIC_MOODLE_URL` | `https://moodle.uniautonoma.edu.co/login/index.php` | Moodle actual. |
| `NEXT_PUBLIC_EVADOCENTE_URL` | `https://nova.uniautonoma.edu.co/Evadocente-app/login` | Evadocente. |
| `WORDPRESS_API_URL` | `https://portal.uniautonoma.edu.co/wp-json/wp/v2/posts` | Feed de noticias (se consulta en el servidor). |

Las noticias se piden al servidor con `_embed=1&per_page=6` y se revalidan cada 5 minutos; los enlaces abren la nota original en el portal con `target="_blank"` y `rel="noopener noreferrer"`.

### Cómo se abren los sistemas externos

La PWA **no usa WebView ni iframes**: Moodle, DataSAE, NOVA y Evadocente se abren en una pestaña nueva del navegador con su dominio oficial visible. Es la decisión acordada con TI (deep links hacia sistemas oficiales) y evita romper logins, cookies o cabeceras de seguridad de los portales institucionales. Moodle, DataSAE y NOVA pasan por una pantalla de salida (`/servicio/[slug]`) que muestra el dominio y el botón **Abrir**; PQRS, Mesa de ayuda y Evadocente abren el enlace directo en pestaña nueva.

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

Pruebas actuales (Vitest): registro de enlaces, mapeo de noticias WordPress, sesión demo, tarjeta de noticia, origen público detrás de túnel, motor del mapa (matriz completa 69×69 de rutas y llegada a cada sitio) y vista del mapa (selectores, pisos, zoom, enlaces).

## Fuera de alcance por ahora

- Mapas externos (Google Maps u otros) y verificación en campo de la planta física; el mapa interno usa datos preliminares por confirmar.
- Google OAuth real y JWT de NOVA.
- Notas, horario, carnet con foto o QR nativos (viven en DataSAE; no hay API).
- Estados reales de trámites (API a medida de NOVA pendiente).
- Biblioteca, LEO IA, Correo y PSE activos (quedan como “Próximamente”).
- Apertura de torniquetes, WebViews y tiendas de aplicaciones.

## Referencias

- Prototipo Figma: <https://www.figma.com/design/DjFLrXws51NZLMMd1rnMsj/Mi-Uniautonoma---Prototipo-baja-fidelidad>
- Informe de validación con TI y matriz de viabilidad v2.0: `../Informe_Validacion_TI_y_Matriz_Viabilidad_Mi_Uniautonoma_v1.pdf`
- Guía de reunión con TI (carnet digital): `../Guia_Reunion_TI_Carnet_Digital_y_Datos_Mi_Uniautonoma_v1.pdf`
- Paleta del prototipo: morado `#3B1E8A`, naranja `#F2542D`, blanco `#FFFFFF`; fondos lavanda `#F7F4FB` / `#F4EFFA` y durazno `#FFF0EA`.
