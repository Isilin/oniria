/**
 * Sans accents, majuscules ni apostrophes courbes : « epee » trouve « Épées »,
 * « d'epaule » trouve « Armes d’épaule ».
 */
export const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/’/g, "'")
    .toLowerCase();

/** Chaque mot cherché est dans le texte, dans n'importe quel ordre. */
export const matchesSearch = (text: string, search: string) => {
  const folded = fold(text);
  return fold(search)
    .split(/\s+/)
    .every((word) => folded.includes(word));
};

/**
 * `filterOptions` d'un Autocomplete rangé par catégorie : on y cherche aussi
 * par le nom de la catégorie, que l'option elle-même n'affiche pas.
 */
export const searchWithCategory =
  <T>(categoryOf: (option: T) => string) =>
  (
    options: T[],
    state: { inputValue: string; getOptionLabel: (option: T) => string },
  ) =>
    options.filter((option) =>
      matchesSearch(
        `${categoryOf(option)} ${state.getOptionLabel(option)}`,
        state.inputValue,
      ),
    );
