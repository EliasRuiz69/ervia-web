/**
 * NEXT_PUBLIC_SITE_ENV = "production" | "staging".
 * Es NEXT_PUBLIC_*: Next.js la incrusta en el build, así que debe existir al construir.
 *
 * Seguro por defecto: solo "production" permite indexar. Si la variable falta o tiene
 * cualquier otro valor, el sitio se trata como staging (noindex).
 */
export type SiteEnv = "production" | "staging";

export const SITE_ENV: SiteEnv =
  process.env.NEXT_PUBLIC_SITE_ENV === "production" ? "production" : "staging";

export const IS_STAGING = SITE_ENV !== "production";

/**
 * NEXT_PUBLIC_META_PIXEL_ID: ID numérico del Meta Pixel. Opcional. Si falta o no es un número, el píxel NO se carga
 * (en staging se deja sin definir). Aun definida, solo se carga si la persona acepta las cookies de marketing.
 * Es NEXT_PUBLIC_*: se incrusta en el build y no es un secreto.
 */
const rawPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
export const META_PIXEL_ID: string | undefined = rawPixelId && /^\d{8,20}$/.test(rawPixelId) ? rawPixelId : undefined;
