import { describe, expect, it } from 'vite-plus/test';
import {
  blockingDependents,
  describeGroups,
  gmOnly,
  missingGroups,
  parentPrerequisite,
  prerequisitesMet,
  requirementGroups,
  attainableSkills,
} from './skills';

const req = (prerequisiteId: string, group = 0) => ({ prerequisiteId, group });
const skill = (id: string, requires = [] as ReturnType<typeof req>[]) => ({
  id,
  requires,
});

describe('prérequis des compétences', () => {
  it("un seul groupe : l'un ou l'autre suffit", () => {
    const requires = [req('epee1'), req('epee2')];
    expect(prerequisitesMet(requires, new Set(['epee2']))).toBe(true);
    expect(prerequisitesMet(requires, new Set())).toBe(false);
  });

  it('un groupe par prérequis : il les faut tous', () => {
    const requires = [req('a', 0), req('b', 1)];
    expect(prerequisitesMet(requires, new Set(['a']))).toBe(false);
    expect(prerequisitesMet(requires, new Set(['a', 'b']))).toBe(true);
    expect(missingGroups(requires, new Set(['a']))).toEqual([['b']]);
  });

  it('mélange : Direct ou Crochet, puis Uppercut et Série', () => {
    const requires = [
      req('direct', 0),
      req('crochet', 0),
      req('uppercut', 1),
      req('serie', 2),
    ];
    expect(requirementGroups(requires)).toEqual([
      ['direct', 'crochet'],
      ['uppercut'],
      ['serie'],
    ]);
    expect(
      prerequisitesMet(requires, new Set(['crochet', 'uppercut', 'serie'])),
    ).toBe(true);
    expect(prerequisitesMet(requires, new Set(['uppercut', 'serie']))).toBe(
      false,
    );
  });

  it('sans prérequis : toujours possible', () => {
    expect(prerequisitesMet([], new Set())).toBe(true);
  });

  it('le prérequis narratif réserve la compétence au MJ', () => {
    expect(gmOnly({ requirement: 'Mentor' })).toBe(true);
    expect(gmOnly({ requirement: '  ' })).toBe(false);
    expect(gmOnly({})).toBe(false);
  });

  it('retient le prérequis demandé, sinon le premier actif', () => {
    const requires = [req('a'), req('b'), req('c', 1)];
    expect(parentPrerequisite(requires, new Set(['b', 'c']), 'c')).toBe('c');
    expect(parentPrerequisite(requires, new Set(['b', 'c']), 'a')).toBe('b');
    expect(parentPrerequisite(requires, new Set())).toBeNull();
  });
});

describe('compétences qui en dépendent', () => {
  it("bloque le retrait d'un prérequis indispensable", () => {
    const base = skill('base');
    const principle = skill('principle', [req('base')]);
    expect(blockingDependents('base', [base, principle])).toEqual([principle]);
  });

  it('ne bloque pas quand un autre prérequis du groupe reste', () => {
    const a = skill('a');
    const b = skill('b');
    const child = skill('child', [req('a'), req('b')]);
    expect(blockingDependents('a', [a, b, child])).toEqual([]);
  });

  it('bloque une technique dont un enchaînement a besoin', () => {
    const t1 = skill('t1');
    const t2 = skill('t2');
    const sequence = skill('seq', [req('t1', 0), req('t2', 1)]);
    expect(blockingDependents('t2', [t1, t2, sequence])).toEqual([sequence]);
  });

  it('ignore une compétence qui ne tenait déjà pas (prérequis rayé)', () => {
    const t1 = skill('t1');
    const sequence = skill('seq', [req('t1', 0), req('t2', 1)]);
    expect(blockingDependents('t1', [t1, sequence])).toEqual([]);
  });
});

describe('texte des prérequis manquants', () => {
  it('écrit « A et (B ou C) »', () => {
    const names: Record<string, string> = { a: 'A', b: 'B', c: 'C' };
    expect(describeGroups([['a'], ['b', 'c']], (id) => names[id])).toBe(
      'A et (B ou C)',
    );
    expect(describeGroups([['b', 'c']], (id) => names[id])).toBe('B ou C');
  });
});

describe('compétences accessibles', () => {
  const skill = (id: string, ...groups: string[][]) => ({
    id,
    requires: groups.flatMap((ids, group) =>
      ids.map((prerequisiteId) => ({ prerequisiteId, group })),
    ),
  });

  it('suit les prérequis de proche en proche', () => {
    const skills = [skill('c', ['b'], ['a']), skill('b', ['a']), skill('a')];
    expect([...attainableSkills(skills)].sort()).toEqual(['a', 'b', 'c']);
  });

  it('écarte une boucle, sauf si un autre chemin y mène', () => {
    const loop = [skill('a', ['b']), skill('b', ['a']), skill('c')];
    expect([...attainableSkills(loop)]).toEqual(['c']);
    const open = [skill('a', ['b']), skill('b', ['a', 'c']), skill('c')];
    expect(attainableSkills(open).size).toBe(3);
  });
});
