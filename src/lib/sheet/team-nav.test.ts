import { describe, expect, it } from 'vite-plus/test';

import { sheetHref, teamsToBrowse } from './team-nav';

const team = (id: string, ...members: string[]) => ({
  id,
  name: id,
  members: members.map((m) => ({ id: m, name: m })),
});
const TEAMS = [
  team('a', 'lyse', 'corwin'),
  team('b', 'corwin', 'pnj'),
  team('c', 'lyse'),
];

describe('fiches d’une table', () => {
  it('garde la table demandée si la fiche y est, sinon la première', () => {
    const of = (sheet: string, wanted: string | null) =>
      teamsToBrowse(TEAMS, sheet, wanted).current?.id;
    expect(of('corwin', 'b')).toBe('b');
    expect(of('corwin', null)).toBe('a');
    expect(of('lyse', 'b')).toBe('a');
  });

  it('laisse de côté les tables où la fiche est seule ou absente', () => {
    expect(teamsToBrowse(TEAMS, 'lyse', 'c').choices).toEqual([TEAMS[0]]);
    expect(teamsToBrowse(TEAMS, 'inconnue', 'a').current).toBeNull();
  });

  it('garde l’onglet ouvert dans l’adresse', () => {
    expect(sheetHref('lyse', 'a')).toBe('/sheet/lyse?table=a');
    expect(sheetHref('lyse', 'a', 3)).toBe('/sheet/lyse?table=a#3');
  });
});
