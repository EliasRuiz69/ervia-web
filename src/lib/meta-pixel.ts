/**
 * Meta Pixel sin dependencias y SIN script en línea. La CSP del sitio solo admite scripts en línea con hash (los de
 * Next, calculados en el build), así que no sirve el fragmento clásico de Meta ni <Script> con contenido: aquí se
 * crea el "fbq" mínimo en código propio y se carga fbevents.js como script externo (permitido: connect.facebook.net).
 *
 * Solo lo invoca <MetaPixel /> cuando hay consentimiento ("accepted") y existe NEXT_PUBLIC_META_PIXEL_ID.
 * Sin consentimiento, esta función jamás toca la red ni crea cookies.
 */

const FBEVENTS_SRC = "https://connect.facebook.net/en_US/fbevents.js";
const PIXEL_COOKIES = ["_fbp", "_fbc"] as const;

type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  push: Fbq;
  loaded: boolean;
  version: string;
  queue: unknown[][];
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

/** true cuando el píxel está iniciado y con permiso concedido; false tras retirar el consentimiento. */
let active = false;
let initialized = false;

function installFbq(): Fbq {
  if (window.fbq) return window.fbq;
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  }) as Fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  window.fbq = fbq;
  window._fbq = fbq;

  const script = document.createElement("script");
  script.async = true;
  script.src = FBEVENTS_SRC;
  document.head.appendChild(script);
  return fbq;
}

/** Inicia el píxel la primera vez; si se había retirado el permiso, lo vuelve a conceder. Idempotente. */
export function startMetaPixel(pixelId: string): void {
  if (typeof window === "undefined" || active) return;
  const fbq = installFbq();
  if (initialized) {
    fbq("consent", "grant");
  } else {
    fbq("init", pixelId);
    initialized = true;
  }
  active = true;
}

/** Registra una vista de página (también en navegaciones internas de Next, que no recargan el documento). */
export function trackMetaPageView(): void {
  if (!active || !window.fbq) return;
  window.fbq("track", "PageView");
}

/** Evento estándar de Meta (p. ej. "Contact", "Lead"). No hace nada sin consentimiento. */
export function trackMetaEvent(name: string, params?: Record<string, unknown>): void {
  if (!active || !window.fbq) return;
  if (params) window.fbq("track", name, params);
  else window.fbq("track", name);
}

function expireCookie(name: string): void {
  const base = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
  document.cookie = base; // cookie del host actual
  const parts = window.location.hostname.split(".");
  if (parts.length >= 2) document.cookie = `${base}; domain=.${parts.slice(-2).join(".")}`; // cookie del dominio raíz
}

/** Retira el permiso: el píxel deja de enviar y se borran sus cookies (_fbp, _fbc). No hace nada si nunca se inició. */
export function stopMetaPixel(): void {
  if (typeof window === "undefined" || !active) return;
  window.fbq?.("consent", "revoke");
  active = false;
  PIXEL_COOKIES.forEach(expireCookie);
}
