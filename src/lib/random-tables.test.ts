import { describe, expect, it } from 'vite-plus/test';
import {
  byCategory,
  facesOf,
  lostByResize,
  type RandomEntry,
  rangeLabel,
  resize,
  setLast,
  withFirst,
} from './random-tables';

const entry = (
  last: number,
  text = '',
  targetId: string | null = null,
): RandomEntry => ({ last, text, targetId });

const ranges = (entries: RandomEntry[]) =>
  withFirst(entries).map((e) => rangeLabel(e.first, e.last));

describe('tables aléatoires', () => {
  it('une entrée par face, puis des plages', () => {
    let entries = facesOf(10);
    expect(entries).toHaveLength(10);
    entries = setLast(entries, 0, 2);
    entries = setLast(entries, 1, 4);
    entries = setLast(entries, 2, 9);
    expect(ranges(entries)).toEqual(['1–2', '3–4', '5–9', '10']);
  });

  it('agrandir une plage garde ce que les autres disaient', () => {
    const entries = [entry(1, 'Un'), entry(2, 'Deux', 'a'), entry(4), entry(6)];
    expect(setLast(entries, 0, 3)).toEqual([
      entry(3, 'Un\nDeux', 'a'),
      entry(4),
      entry(6),
    ]);
  });

  it('agrandir refuse de choisir entre deux liens', () => {
    const entries = [entry(1, '', 'a'), entry(2, '', 'b')];
    expect(() => setLast(entries, 0, 2)).toThrow('deux tables');
    expect(setLast([entry(1, '', 'a'), entry(2, '', 'a')], 0, 2)).toEqual([
      entry(2, '', 'a'),
    ]);
  });

  it('réduire une plage libère une entrée vide', () => {
    const entries = [entry(5, 'Loup'), entry(6, 'Ours')];
    expect(setLast(entries, 0, 2)).toEqual([
      entry(2, 'Loup'),
      entry(5),
      entry(6, 'Ours'),
    ]);
    expect(setLast(entries, 0, 5)).toEqual(entries);
  });

  it('une plage reste entre son début et la fin du dé', () => {
    const entries = [entry(2), entry(6)];
    for (const last of [2, 7, 0, Number.NaN, 3.5]) {
      expect(() => setLast(entries, 1, last)).toThrow('entre 3 et 6');
    }
  });

  it('changer de dé ajoute des faces, ou dit ce qui se perd', () => {
    const entries = [entry(4, 'Loup'), entry(6, 'Ours')];
    expect(ranges(resize(entries, 8))).toEqual(['1–4', '5–6', '7', '8']);
    expect(resize(entries, 4)).toEqual([entry(4, 'Loup')]);
    expect(lostByResize(entries, 4)).toMatchObject([{ text: 'Ours' }]);
    // Une plage coupée garde son texte.
    expect(resize([entry(6, 'Tout')], 4)).toEqual([entry(4, 'Tout')]);
    expect(lostByResize([entry(6, 'Tout')], 4)).toEqual([]);
  });

  it('range par catégorie, les tables sans catégorie à la fin', () => {
    const t = (category: string, name: string) => ({ category, name });
    expect(
      byCategory([
        t('', 'Z'),
        t('Voyage', 'B'),
        t('Été', 'A'),
        t('Voyage', 'A'),
      ]),
    ).toEqual([
      { category: 'Été', tables: [t('Été', 'A')] },
      { category: 'Voyage', tables: [t('Voyage', 'A'), t('Voyage', 'B')] },
      { category: '', tables: [t('', 'Z')] },
    ]);
  });
});
