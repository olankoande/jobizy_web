import type { Locale } from "../types";

/**
 * Langue de l'interface, lue depuis l'URL (/fr-CA/... ou /en-CA/...).
 * Sert aux formats de date et de montant des petits utilitaires qui n'ont pas
 * accès au contexte React : la langue étant toujours dans l'URL, le rendu suit
 * automatiquement le changement de langue.
 */
export function uiLocale(): Locale {
  if (typeof window === "undefined") return "fr-CA";
  return window.location.pathname.split("/").filter(Boolean)[0] === "en-CA" ? "en-CA" : "fr-CA";
}
