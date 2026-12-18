/**
 * Registro de Sistemas Terceros de Mi Uniautónoma.
 *
 * Cada sistema declara CÓMO se autentica (`auth`). No todos usan el mismo
 * mecanismo y no se debe asumir que sí: verificar cada flujo real es parte de
 * mantener este archivo.
 *
 * Modos soportados:
 *
 * - `google-session`: el sistema usa Google Identity Services (GIS) y toma la
 *   sesión de Google que el navegador ya tiene abierta. No vuelve a pedir
 *   credenciales. NOVA y Evadocente funcionan así (ambos cargan
 *   `accounts.google.com/gsi/client`).
 *
 * - `oauth-redirect`: el sistema expone un endpoint propio que inicia OAuth2
 *   contra Google. Al abrirlo se salta su formulario de login y va directo a
 *   Google, que reutiliza la sesión abierta. No inyectamos nada: usamos su
 *   endpoint oficial tal cual. DataSAE funciona así.
 *
 * - `manual`: el sistema tiene login propio (usuario/contraseña, LDAP, Koha…).
 *   Se abre su URL y el usuario se autentica allí. No se le pasa ningún dato.
 *
 * REGLA DE SEGURIDAD: nunca se construye a mano una URL de Google con el
 * `client_id` de un tercero. Eso sería suplantar su cliente OAuth y podría
 * romper su flujo o exponer su `state`. Solo se usan endpoints oficiales.
 */

/** Mecanismo de autenticación real del sistema tercero. */
export type AuthMode = 'google-session' | 'oauth-redirect' | 'manual';

export interface ThirdPartySystem {
  id: string;
  name: string;
  description: string;
  icon: string; // nombre del icono Lucide (para referencia, no se usa en UI actual)
  category: 'academico' | 'administrativo' | 'bienestar' | 'otro';
  /** Cómo entra el usuario a este sistema. Determina si se aplica SSO o no. */
  auth: AuthMode;
  sso: {
    baseUrl: string;
    loginPath: string;
    extraParams?: Record<string, string>;
  };
  launch: {
    mode: 'new-tab' | 'same-tab' | 'iframe';
  };
  enabled: boolean;
  order: number;
}

export const THIRD_PARTY_SYSTEMS: ThirdPartySystem[] = [
  {
    id: 'moodle',
    name: 'Moodle',
    description: 'Cursos y tareas',
    icon: 'book-open',
    category: 'academico',
    /**
     * Moodle tiene su propio plugin OAuth2, pero su endpoint
     * `/auth/oauth2/login.php?id=1` exige un `sesskey` que solo existe dentro de
     * una sesión de Moodle ya iniciada. No se puede enlazar desde fuera, así que
     * el usuario entra por su página de login (donde el botón de Google es un
     * clic).
     */
    auth: 'manual',
    sso: {
      baseUrl: 'https://moodle.uniautonoma.edu.co',
      loginPath: '/login/index.php',
    },
    launch: { mode: 'new-tab' },
    enabled: true,
    order: 1,
  },
  {
    id: 'autoservicio',
    name: 'Autoservicio',
    description: 'Notas y horario · DataSAE',
    icon: 'graduation-cap',
    category: 'academico',
    /**
     * DataSAE (Symfony) expone `/connect/google`, que responde 302 hacia Google
     * con su `client_id` y su `state` (guardado en la sesión PHP). Abriendo ese
     * endpoint se omite su formulario y, si el usuario ya tiene sesión de Google,
     * entra sin escribir credenciales. Es su flujo oficial: no inyectamos nada.
     */
    auth: 'oauth-redirect',
    sso: {
      // El host real es datasae (uniautonomacauca.datasae.co), no "datasafe".
      baseUrl: 'https://uniautonomacauca.datasae.co',
      loginPath: '/siga_new/web/app.php/connect/google',
    },
    launch: { mode: 'new-tab' },
    enabled: true,
    order: 2,
  },
  {
    id: 'nova',
    name: 'NOVA',
    description: 'Sistema PQRS — Peticiones, Quejas, Reclamos y Sugerencias',
    icon: 'messages-square',
    category: 'administrativo',
    /**
     * NOVA usa Google Identity Services (`response_type=id_token`), por lo que
     * reutiliza la sesión de Google del navegador sin pedir credenciales.
     */
    auth: 'google-session',
    sso: {
      baseUrl: 'https://nova.uniautonoma.edu.co',
      loginPath: '/login',
    },
    launch: { mode: 'new-tab' },
    enabled: true,
    order: 3,
  },
  {
    id: 'biblioteca',
    name: 'Biblioteca',
    description: 'Catálogo y préstamos',
    icon: 'library',
    category: 'academico',
    // Koha: formulario clásico usuario/contraseña (`/cgi-bin/koha/opac-user.pl`).
    // No soporta Google ni ningún SSO.
    auth: 'manual',
    sso: {
      baseUrl: 'https://biblioteca.uniautonoma.edu.co',
      loginPath: '/',
    },
    launch: { mode: 'new-tab' },
    enabled: true,
    order: 4,
  },
  {
    id: 'evadocente',
    name: 'Evadocente',
    description: 'Evaluación docente',
    icon: 'star',
    category: 'academico',
    /**
     * Evadocente es una SPA alojada dentro de NOVA que también carga
     * `accounts.google.com/gsi/client`, así que reutiliza la misma sesión de
     * Google y no pide credenciales de nuevo.
     */
    auth: 'google-session',
    sso: {
      baseUrl: 'https://nova.uniautonoma.edu.co',
      loginPath: '/Evadocente-app/login',
    },
    launch: { mode: 'new-tab' },
    enabled: true,
    order: 5,
  },
  {
    id: 'tramites',
    name: 'Trámites',
    description: 'Solicitudes y PQRS',
    icon: 'clipboard-list',
    category: 'administrativo',
    auth: 'manual',
    sso: {
      baseUrl: 'https://tramites.uniautonoma.edu.co',
      loginPath: '/login',
    },
    launch: { mode: 'new-tab' },
    // El host no resuelve por DNS. Se deja apagado hasta que TI confirme la URL.
    enabled: false,
    order: 6,
  },
  {
    id: 'bienestar',
    name: 'Bienestar',
    description: 'Salud, deportes, cultura',
    icon: 'heart',
    category: 'bienestar',
    auth: 'manual',
    sso: {
      baseUrl: 'https://bienestar.uniautonoma.edu.co',
      loginPath: '/',
    },
    launch: { mode: 'new-tab' },
    // El host no resuelve por DNS. Se deja apagado hasta que TI confirme la URL.
    enabled: false,
    order: 7,
  },
  {
    id: 'pse',
    name: 'PSE',
    description: 'Pagos en línea',
    icon: 'circle-dollar-sign',
    category: 'administrativo',
    auth: 'manual',
    sso: {
      baseUrl: 'https://pse.uniautonoma.edu.co',
      loginPath: '/login',
    },
    launch: { mode: 'new-tab' },
    enabled: false, // Próximamente
    order: 8,
  },

  {
    id: 'mi-firebase-app',
    name: 'Mi App Firebase (Test)',
    description: 'Proyecto Firebase de prueba con Google Auth',
    icon: 'flame',
    category: 'otro',
    auth: 'manual',
    sso: {
      baseUrl: 'https://mvp-fast-service.firebaseapp.com',
      loginPath: '/__/auth/handler',
      extraParams: {
        firebase_ui: '1',
      },
    },
    launch: { mode: 'new-tab' },
    enabled: false,
    order: 9,
  },
  {
    id: 'test-sso-generico',
    name: 'Test SSO Genérico (Validación)',
    description: 'Valida que login_hint + hd funcionan en Google con nuestro OAuth',
    icon: 'check-circle',
    category: 'otro',
    auth: 'manual',
    sso: {
      baseUrl: 'https://accounts.google.com',
      loginPath: '/o/oauth2/v2/auth',
      extraParams: {
        client_id: process.env.GOOGLE_CLIENT_ID || '',
        redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/auth/callback/google`,
        response_type: 'code',
        scope: 'openid email profile',
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
    launch: { mode: 'new-tab' },
    // Artefacto de validación: no debe mostrarse a los estudiantes.
    enabled: false,
    order: 99,
  },
];

export function getEnabledSystems(): ThirdPartySystem[] {
  return THIRD_PARTY_SYSTEMS.filter((s) => s.enabled).sort((a, b) => a.order - b.order);
}

export function getSystemById(id: string): ThirdPartySystem | undefined {
  return THIRD_PARTY_SYSTEMS.find((s) => s.id === id);
}

/**
 * Indica si el sistema evita volver a escribir credenciales.
 *
 * true para `google-session` (reutiliza la sesión de Google) y para
 * `oauth-redirect` (entra por el endpoint OAuth oficial del sistema, que a su
 * vez reutiliza la sesión de Google).
 */
export function hasSSO(itemId: string): boolean {
  const system = getSystemById(itemId);
  return system !== undefined && system.enabled && system.auth !== 'manual';
}

/** Etiqueta corta para mostrar en la tarjeta del directorio. */
export function getAccessLabel(system: ThirdPartySystem): string | null {
  switch (system.auth) {
    case 'google-session':
      return 'Acceso directo';
    case 'oauth-redirect':
      return 'Acceso con Google';
    default:
      return null;
  }
}

/**
 * Construye la URL con la que se abre el sistema.
 *
 * - `google-session`: añade `login_hint` y `hd` para que Google preseleccione la
 *   cuenta institucional. En GIS el parámetro es informativo; el acceso sin
 *   credenciales lo produce la sesión de Google ya abierta.
 * - `oauth-redirect`: devuelve el endpoint OAuth del sistema sin añadir nada.
 *   Sus parámetros los genera él mismo; tocarlos rompería su `state`.
 * - `manual`: devuelve la URL del sistema sin ningún parámetro nuestro. No se
 *   le pasa el correo del usuario ni datos de Google a terceros.
 */
export function buildLaunchUrl(system: ThirdPartySystem, userEmail: string): string {
  const url = new URL(system.sso.loginPath, system.sso.baseUrl);

  if (system.auth === 'google-session') {
    url.searchParams.set('login_hint', userEmail);
    url.searchParams.set('hd', 'uniautonoma.edu.co');
  }

  if (system.sso.extraParams) {
    for (const [key, value] of Object.entries(system.sso.extraParams)) {
      url.searchParams.set(key, value);
    }
  }

  return url.toString();
}

/** Alias de compatibilidad. */
export function buildSSOUrl(system: ThirdPartySystem, userEmail: string): string {
  return buildLaunchUrl(system, userEmail);
}
