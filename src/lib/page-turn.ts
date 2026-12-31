/**
 * La feuille qui tourne, en papier souple : elle s'enroule sur un cylindre
 * qui la parcourt de droite à gauche. Le bas part le premier et le haut suit,
 * si bien que le pli n'est jamais droit. Calculée d'avance, image par image,
 * pour une animation CSS (voir theme.ts et use-page-turn.ts).
 *
 * Tout est en pixels de la fenêtre.
 */

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Images calculées ; le navigateur relie l'une à l'autre. */
const FRAMES = 24;
/** Points le long du pli, de haut en bas. */
const POINTS = 12;
/** Retard du haut de la feuille sur le bas, en part de la durée. */
const LAG = 0.15;
/** Distance de l'œil : ce qui se soulève paraît un peu plus grand. */
const EYE = 3000;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** Le coin se soulève dès le clic, la feuille file, puis ralentit. */
const ease = (t: number) => {
  const n = clamp(t);
  return 0.55 * n + 0.45 * ((1 - Math.cos(Math.PI * n)) / 2);
};

/** Rayon de l'enroulement : large sur un écran, serré sur un téléphone. */
export const curlRadius = (leaf: Box) =>
  Math.min(120, (leaf.right - leaf.left) * 0.14);

/**
 * La feuille à la hauteur `v` (0 en haut, 1 en bas) à l'instant `t` :
 * - `edge` : le bord extérieur du pli, au-delà duquel elle est décollée ;
 * - `free` : son bord libre, rabattu par-dessus ;
 * - `edgeLift`, `freeLift` : la hauteur de ces deux bords au-dessus de la table.
 */
export const curlAt = (leaf: Box, t: number, v: number) => {
  const r = curlRadius(leaf);
  // Le retard s'accentue vers le haut : le pli s'incurve, sans raideur.
  const progress = ease(t * (1 + LAG) - LAG * (1 - v) ** 1.6);
  // À la fin, le pli est sorti de l'écran, à gauche.
  const fold = leaf.right + (-2 * r - leaf.right) * progress;
  const lifted = leaf.right - fold;
  const turn = lifted / r;
  const lift = (angle: number) => r * (1 - Math.cos(angle));
  return {
    edge: fold + r * Math.sin(Math.min(turn, Math.PI / 2)),
    edgeLift: lift(Math.min(turn, Math.PI / 2)),
    free:
      turn < Math.PI
        ? fold + r * Math.sin(turn)
        : fold - (lifted - Math.PI * r),
    freeLift: lift(Math.min(turn, Math.PI)),
  };
};

const polygon = (points: [number, number][]) =>
  `polygon(${points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`;

/**
 * Les trois mouvements, à chaque image :
 * - `front` : ce qui reste à plat de la feuille, dans son propre repère ;
 * - `back` : son verso rabattu ;
 * - `light` : la lumière sur l'arrondi, qui suit le pli.
 */
export const pageTurnFrames = (leaf: Box, height: number) => {
  // Seulement ce qui se voit, car la feuille dépasse l'écran : le pli part
  // ainsi du bas de l'écran, dès le clic.
  const top = Math.max(leaf.top, -40);
  const bottom = Math.min(leaf.bottom, height + 40);
  const eye = height / 2;
  const raise = (y: number, lift: number) => eye + (y - eye) * (1 + lift / EYE);

  return Array.from({ length: FRAMES + 1 }, (_, i) => {
    const t = i / FRAMES;
    const rows = Array.from({ length: POINTS + 1 }, (_, j) => {
      const v = j / POINTS;
      return { y: top + (bottom - top) * v, ...curlAt(leaf, t, v) };
    });
    const middle = curlAt(leaf, t, (eye - top) / (bottom - top)).edge;
    const slope = Math.atan(
      (rows[0].edge - rows[POINTS].edge) / (bottom - top),
    );
    return {
      offset: t,
      front: polygon([
        // Large à gauche, en haut et en bas : l'ombre de la feuille reste.
        [-60, top - leaf.top - 60],
        [rows[0].edge - leaf.left, top - leaf.top - 60],
        ...rows.map(({ edge, y }): [number, number] => [
          edge - leaf.left,
          y - leaf.top,
        ]),
        [rows[POINTS].edge - leaf.left, bottom - leaf.top + 60],
        [-60, bottom - leaf.top + 60],
      ]),
      back: polygon([
        ...rows.map(({ edge, edgeLift, y }): [number, number] => [
          edge,
          raise(y, edgeLift),
        ]),
        ...rows
          .map(({ free, freeLift, y }): [number, number] => [
            free,
            raise(y, freeLift),
          ])
          .reverse(),
      ]),
      light: `translate(${middle.toFixed(1)}px, ${eye.toFixed(1)}px) rotate(${slope.toFixed(4)}rad)`,
    };
  });
};

/** Les mêmes, en `@keyframes`. */
export const pageTurnCss = (leaf: Box, height: number) => {
  const frames = pageTurnFrames(leaf, height);
  const keyframes = (
    name: string,
    rule: (frame: (typeof frames)[number]) => string,
  ) =>
    `@keyframes ${name}{${frames
      .map((f) => `${(f.offset * 100).toFixed(3)}%{${rule(f)}}`)
      .join('')}}`;
  return [
    keyframes('oniria-leaf-front', (f) => `clip-path:${f.front}`),
    keyframes('oniria-leaf-back', (f) => `clip-path:${f.back}`),
    keyframes('oniria-leaf-light', (f) => `transform:${f.light}`),
  ].join('\n');
};
