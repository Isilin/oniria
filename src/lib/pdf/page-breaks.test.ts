import { renderToBuffer } from '@react-pdf/renderer';
import { cloneElement } from 'react';
import { describe, expect, it } from 'vite-plus/test';
import { SheetDocument } from './documents';
import { lyse } from './fixtures';
import { registerFonts } from './fonts';
import { buildModel } from './model';
import { HEADING_PRESENCE } from './primitives';

type Node = {
  props?: { fixed?: boolean; minPresenceAhead?: number };
  box?: { height: number };
  children?: Node[];
  value?: string;
};

const textOf = (node: Node): string =>
  node.value ?? (node.children ?? []).map(textOf).join('');

/** Les pages mises en page par react-pdf, avant leur dessin. */
const layout = async (document: ReturnType<typeof SheetDocument>) => {
  let pages: Node[] = [];
  const onRender = (result: unknown) => {
    pages =
      (result as { _INTERNAL__LAYOUT__DATA_: Node })._INTERNAL__LAYOUT__DATA_
        .children ?? [];
  };
  await renderToBuffer(cloneElement(document, { onRender }));
  return pages;
};

/** Le titre de section laissé seul au bas d'une page, s'il y en a un. */
const orphan = (page: Node) => {
  const shown = (page.children ?? []).filter(
    (n) => !n.props?.fixed && (n.box?.height ?? 0) > 0,
  );
  const last = shown.at(-1);
  return last?.props?.minPresenceAhead === HEADING_PRESENCE
    ? textOf(last)
    : null;
};

describe('sauts de page', () => {
  it('un titre de section ne finit jamais une page, quelle que soit la longueur de la fiche', async () => {
    registerFonts();
    const base = lyse();
    const [soul, spirit] = base.golems;
    const orphans: string[] = [];
    // De 1 à 4 golems d'âme, de 1 à 5 lignes : le contenu glisse d'une ligne
    // à la fois devant le bas des pages.
    for (let golems = 1; golems <= 4; golems += 1) {
      for (let lines = 1; lines <= 5; lines += 1) {
        const sheet = {
          ...base,
          notes: '',
          xpEntries: [],
          golems: [
            ...Array.from({ length: golems }, (_, i) => ({
              ...soul,
              id: `golem-${i}`,
              artefacts: soul.artefacts.slice(0, lines),
            })),
            spirit,
          ],
        };
        const pages = await layout(SheetDocument({ model: buildModel(sheet) }));
        expect(pages.length).toBeGreaterThan(2);
        for (const title of pages.map(orphan)) {
          if (title) orphans.push(`${golems} × ${lines} : ${title}`);
        }
      }
    }
    expect(orphans).toEqual([]);
  }, 60_000);
});
