import { describe, expect, it } from 'vite-plus/test';

import { matchesSearch, searchWithCategory } from './search';

describe('recherche', () => {
  it('ignore accents, majuscules, apostrophes et ordre des mots', () => {
    expect(matchesSearch('Épées Noces du fer', 'epee')).toBe(true);
    expect(matchesSearch('Armes d’épaule', "d'epaule")).toBe(true);
    expect(matchesSearch('Ambidextrie La mante', 'mante ambi')).toBe(true);
    expect(matchesSearch('Ambidextrie La mante', 'mante hydre')).toBe(false);
  });

  it('une recherche vide, ou faite d’espaces, montre tout', () => {
    expect(matchesSearch('Dagues', '')).toBe(true);
    expect(matchesSearch('Dagues', '  ')).toBe(true);
  });

  it('trouve une option par sa catégorie ou par son libellé', () => {
    const options = [
      { category: 'Dagues', name: 'Perce-organes' },
      { category: 'Haches', name: 'Demi-lune' },
    ];
    const search = (inputValue: string) =>
      searchWithCategory<(typeof options)[number]>((o) => o.category)(options, {
        inputValue,
        getOptionLabel: (o) => o.name,
      }).map((o) => o.name);
    expect(search('dague')).toEqual(['Perce-organes']);
    expect(search('lune')).toEqual(['Demi-lune']);
    expect(search('dague lune')).toEqual([]);
  });
});
