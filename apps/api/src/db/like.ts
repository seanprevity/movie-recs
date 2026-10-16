/** Escapes LIKE/ILIKE wildcards so the text matches literally: "100%" finds "100%", not "100<anything>". */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}
