"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { readConsent, subscribeConsent } from "@/lib/consent";
import { META_PIXEL_ID } from "@/lib/env";
import { startMetaPixel, stopMetaPixel, trackMetaEvent, trackMetaPageView } from "@/lib/meta-pixel";

/**
 * Cargador del Meta Pixel. No pinta nada. Se carga SOLO si hay consentimiento ("accepted") y NEXT_PUBLIC_META_PIXEL_ID
 * está definida (en staging basta con no definirla). Sin decisión o con "rejected" no se descarga nada de Meta.
 * Si alguien acepta y luego rechaza (Preferencias de cookies), el píxel deja de enviar y se borran sus cookies.
 * Registra un PageView al aceptar y en cada cambio de ruta, y un evento "Contact" por cada clic en un elemento con
 * data-cta="whatsapp" (un solo listener delegado; content_name = su data-location). El evento "Lead" lo envía el
 * formulario de contacto al enviarse con éxito. Sin consentimiento, trackMetaEvent no hace nada.
 */
export function MetaPixel() {
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => null);
  const pathname = usePathname();

  useEffect(() => {
    if (!META_PIXEL_ID) return;
    if (consent === "accepted") {
      startMetaPixel(META_PIXEL_ID);
      trackMetaPageView();
    } else {
      stopMetaPixel();
    }
  }, [consent, pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const cta = target.closest('[data-cta="whatsapp"]');
      if (!cta) return;
      trackMetaEvent("Contact", { content_name: cta.getAttribute("data-location") ?? "whatsapp" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
