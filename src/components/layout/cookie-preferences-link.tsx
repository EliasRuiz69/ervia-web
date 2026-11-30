"use client";

import { openConsentPreferences } from "@/lib/consent";

/** Enlace "Preferencias de cookies" del pie: reabre el aviso sin borrar la decisión guardada. */
export function CookiePreferencesLink({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openConsentPreferences} className={className}>
      Preferencias de cookies
    </button>
  );
}
