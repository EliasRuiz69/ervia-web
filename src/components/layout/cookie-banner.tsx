"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { CONSENT_OPEN_EVENT, type ConsentStatus, readConsent, saveConsent, subscribeConsent } from "@/lib/consent";
import { cn } from "@/lib/utils";

const noopSubscribe = () => () => {};

/**
 * Aviso de cookies de marketing (Meta Pixel). docs/design-base.md §3: fijo abajo, fondo navy-900, borde superior
 * sutil, botones con radio 12 px (NO pill). Los dos botones tienen el mismo tamaño, van juntos y rechazar cuesta
 * lo mismo que aceptar (un clic).
 *
 * - No se pinta en el servidor (SSG): así nadie ve un destello del aviso si ya decidió. Aparece tras hidratar, solo si
 *   no hay decisión guardada.
 * - "Preferencias de cookies" (pie) lo reabre con CONSENT_OPEN_EVENT y mueve el foco al aviso.
 * - Mientras está visible no tapa el botón flotante de WhatsApp: publica su altura en --cookie-banner-h y el botón sube.
 * - Este componente solo guarda la decisión; no carga nada de Meta (eso lo hará el cargador del píxel, que lee el consentimiento).
 */
export function CookieBanner() {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => null);
  const [reopened, setReopened] = useState(false);
  // Respaldo por si el navegador bloquea localStorage: la decisión no se guardaría y el aviso no se cerraría.
  const [dismissed, setDismissed] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const onOpen = () => {
      setDismissed(false);
      setReopened(true);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (reopened) ref.current?.focus();
  }, [reopened]);

  const visible = mounted && !dismissed && (consent === null || reopened);

  // Publica la altura del aviso en --cookie-banner-h (en <html>) mientras está visible: el botón flotante de WhatsApp
  // la usa para subir por encima del aviso y no quedar tapado. Se limpia al cerrarse.
  useEffect(() => {
    const el = ref.current;
    if (!visible || !el) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty("--cookie-banner-h", `${el.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--cookie-banner-h");
    };
  }, [visible]);

  if (!visible) return null;

  function decide(status: ConsentStatus) {
    saveConsent(status);
    setReopened(false);
    setDismissed(true);
  }

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-label="Aviso de cookies"
      className={cn(
        "fixed inset-x-0 bottom-0 z-[60] border-t border-border-subtle bg-surface-page px-5 py-5 outline-none md:px-6",
        "pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-raised",
        "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-300",
      )}
    >
      <div className="mx-auto flex w-full max-w-[1140px] flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-8">
        <p className="text-[15px] leading-relaxed text-text-body md:max-w-[680px]">
          Usamos cookies de marketing (Meta Pixel) para medir nuestros anuncios. Solo se activan si las aceptas. Con
          &laquo;Solo necesarias&raquo; el sitio funciona igual. Más detalles en la{" "}
          <Link
            href="/politica-de-cookies"
            className="font-semibold text-blue-400 underline underline-offset-2 hover:text-blue-300"
          >
            Política de Cookies
          </Link>
          .
        </p>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
          <Button variant="outline" className="rounded-md! sm:min-w-[160px]" onClick={() => decide("rejected")}>
            Solo necesarias
          </Button>
          <Button variant="primary" className="rounded-md! sm:min-w-[160px]" onClick={() => decide("accepted")}>
            Aceptar
          </Button>
        </div>
      </div>
    </section>
  );
}
