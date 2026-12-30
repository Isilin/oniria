import type { TeamSummary } from '@/lib/db/sheet';

/** Paramètre d'adresse : la table d'où l'on parcourt les fiches. */
export const TEAM_PARAM = 'table';

/** Adresse d'une fiche ouverte depuis une table, sur l'onglet `tab`. */
export const sheetHref = (sheetId: string, teamId: string, tab = 0) =>
  `/sheet/${sheetId}?${TEAM_PARAM}=${encodeURIComponent(teamId)}${tab > 0 ? `#${tab}` : ''}`;

/**
 * Les tables où la fiche a sa place avec d'autres, et celle qu'on parcourt :
 * la table demandée par l'adresse si la fiche y est, sinon la première.
 */
export const teamsToBrowse = (
  teams: TeamSummary[],
  sheetId: string,
  wanted: string | null,
) => {
  const choices = teams.filter(
    (t) => t.members.length > 1 && t.members.some((m) => m.id === sheetId),
  );
  return {
    choices,
    current: choices.find((t) => t.id === wanted) ?? choices[0] ?? null,
  };
};
