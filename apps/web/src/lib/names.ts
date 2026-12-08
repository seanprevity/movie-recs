/** "Michael Mann" -> "MM". Used where a person has no photo. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/**
 * "organized crime" -> "Organized Crime". Only first letters are raised, so names
 * like "DiCaprio" or "McConaughey" keep their inner capitals.
 */
export function capitalizeWords(text: string): string {
  return text
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
