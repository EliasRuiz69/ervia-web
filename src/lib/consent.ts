/**
 * Consentimiento de cookies de marketing (Meta Pixel). Módulo SIN interfaz y sin dependencias: lo usarán el banner,
 * el cargador del píxel y el enlace "Preferencias de cookies" del pie. No carga ni bloquea nada por sí mismo.
 *
 * - Sin decisión guardada (`null`): el sitio se comporta como si se hubiera rechazado; el píxel NO se carga.
 * - Se guarda en localStorage['ervia_cookie_consent'] (clave definida en docs/design-base.md) como JSON versionado:
 *   si algún día cambia lo que se pide (otra categoría, otro proveedor), se sube CONSENT_VERSION y se vuelve a preguntar.
 * - Todas las funciones son seguras en el servidor (SSG) y con el almacenamiento bloqueado (modo privado, políticas del
 *   navegador): leer devuelve `null` y guardar no lanza error.
 */

export const CONSENT_STORAGE_KEY = "ervia_cookie_consent";
export const CONSENT_VERSION = 1;

/** Evento que se emite en `window` cada vez que cambia la decisión (la pestaña actual; `storage` cubre las demás). */
export const CONSENT_CHANGE_EVENT = "ervia:consent-change";
/** Evento para volver a abrir el panel de preferencias (enlace del pie) sin borrar la decisión actual. */
export const CONSENT_OPEN_EVENT = "ervia:consent-open";

/** "accepted" = cookies de marketing (Meta Pixel) permitidas; "rejected" = solo las necesarias. */
export type ConsentStatus = "accepted" | "rejected";

type StoredConsent = { version: number; marketing: boolean; updatedAt: string };

/** Lee la decisión guardada. `null` = aún no ha decidido (o el dato no es válido o es de otra versión). */
export function readConsent(): ConsentStatus | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<StoredConsent> | null;
    if (!data || data.version !== CONSENT_VERSION || typeof data.marketing !== "boolean") return null;
    return data.marketing ? "accepted" : "rejected";
  } catch {
    return null;
  }
}

/** Guarda la decisión y avisa a quien esté escuchando. No lanza error si el almacenamiento no está disponible. */
export function saveConsent(status: ConsentStatus): void {
  if (typeof window === "undefined") return;
  try {
    const value: StoredConsent = {
      version: CONSENT_VERSION,
      marketing: status === "accepted",
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Sin almacenamiento: la decisión solo vale mientras dure la página (el aviso volverá a salir en la próxima visita).
  }
  window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
}

/** Pide que se abra el panel de preferencias (la decisión guardada no se borra hasta que la persona elija otra). */
export function openConsentPreferences(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
}

/**
 * Suscripción compatible con `useSyncExternalStore(subscribeConsent, readConsent, () => null)`.
 * Escucha los cambios de esta pestaña y los de otras pestañas del mismo navegador.
 */
export function subscribeConsent(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === CONSENT_STORAGE_KEY) onChange();
  };
  window.addEventListener(CONSENT_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
