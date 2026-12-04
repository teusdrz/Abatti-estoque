/** Remove acentos e padroniza para busca: "Calçado Couro" -> "calcado couro". */
export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Escapa curingas do LIKE (% e _) para buscas literais. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export const nowIso = () => new Date().toISOString();
