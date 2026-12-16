export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

/** Iniciales para avatares: “Deiby Ramírez” → “DR”. */
export function getInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (words.length === 0) return "U";
  return words.map((word) => word.charAt(0).toUpperCase()).join("");
}

/** Primera letra para el avatar circular del encabezado. */
export function getAvatarLetter(name: string): string {
  return getInitials(name).charAt(0) || "U";
}
