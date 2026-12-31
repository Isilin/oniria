import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

import { xpTotals } from '@/lib/rules/xp';
import { itemFromModel } from '@/lib/sheet/equipment-models';
import { STAT_KEYS } from '@/lib/sheet/fields';

import { fakeGoogle } from './testing/fake-google';
import { startTestDatabase } from './testing/test-db';

/**
 * L'application entière sur une base PGlite migrée, avec les personnages de
 * test (ensureTestData) et un Google imité.
 */
type App = ReturnType<typeof import('./app').createApp>;
type Prisma = typeof import('@/lib/db/prisma').default;

let app: App;
let prisma: Prisma;
let stop: () => Promise<void>;
const google = fakeGoogle();

const INDEX_HTML =
  '<!doctype html><html lang="fr"><head><title>Lunes d&#x27;Oniria</title></head><body><div id="root"></div></body></html>';

const MJ = 'test-user-mj';
const JOUEUSE = 'test-user-joueuse';
const JOUEUR = 'test-user-joueur';

beforeAll(async () => {
  ({ stop } = await startTestDatabase());
  // Après startTestDatabase : le client Prisma lit l'URL de la base de test.
  prisma = (await import('@/lib/db/prisma')).default;
  const { createApp } = await import('./app');
  const { ensureTestData } = await import('@/lib/server/test-data');
  await ensureTestData(prisma);
  app = createApp({
    google: google.oauth,
    origin: undefined,
    checkDatabase: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
    indexHtml: () => INDEX_HTML,
  });
}, 120_000);

afterAll(async () => {
  await prisma?.$disconnect();
  await stop?.();
});

/** Cookie d'une session ouverte en base pour `userId`. */
const sessionOf = async (userId: string, expiresInMs = 86_400_000 * 30) => {
  const sessionToken = `token-${userId}-${Math.random()}`;
  await prisma.session.create({
    data: {
      sessionToken,
      userId,
      expires: new Date(Date.now() + expiresInMs),
    },
  });
  return `authjs.session-token=${sessionToken}`;
};

const call = async (
  path: string,
  {
    as,
    method = 'GET',
    body,
    cookie,
  }: { as?: string; method?: string; body?: unknown; cookie?: string } = {},
) => {
  const headers: Record<string, string> = {};
  const cookies = [cookie, as ? await sessionOf(as) : undefined].filter(
    Boolean,
  );
  if (cookies.length) headers.Cookie = cookies.join('; ');
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return app.request(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
};

const sheetOf = async (userId: string) =>
  prisma.sheet.findFirstOrThrow({ where: { userId }, select: { id: true } });

describe('santé', () => {
  it('répond 200 quand la base répond', async () => {
    const res = await call('/api/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });
});

describe('session', () => {
  it('null sans cookie', async () => {
    const res = await call('/api/auth/session');
    expect(res.status).toBe(200);
    expect(await res.json()).toBeNull();
  });

  it('la session au format de useSession()', async () => {
    const res = await call('/api/auth/session', { as: MJ });
    const body = await res.json();
    expect(body).toMatchObject({
      user: {
        id: MJ,
        name: 'MJ de test',
        email: 'mj@test.oniria.invalid',
        role: 'ADMIN',
      },
    });
    expect(Object.keys(body.user).sort()).toEqual(
      ['email', 'id', 'image', 'name', 'role'].sort(),
    );
    expect(new Date(body.expires).valueOf()).toBeGreaterThan(Date.now());
    expect(res.headers.get('Cache-Control')).toBe(
      'private, no-cache, no-store',
    );
  });

  it('expirée : supprimée en base et cookie effacé', async () => {
    const cookie = await sessionOf(JOUEUSE, -1000);
    const res = await call('/api/auth/session', { cookie });
    expect(await res.json()).toBeNull();
    expect(res.headers.get('Set-Cookie')).toMatch(/authjs\.session-token=;/);
    const token = cookie.split('=')[1];
    expect(
      await prisma.session.findUnique({ where: { sessionToken: token } }),
    ).toBeNull();
  });

  it('prolongée de 30 jours une fois par jour, comme Auth.js', async () => {
    // Échéance dans 20 jours : vue il y a plus d'un jour.
    const cookie = await sessionOf(JOUEUSE, 20 * 86_400_000);
    const token = cookie.split('=')[1];
    await call('/api/auth/session', { cookie });
    const row = await prisma.session.findUniqueOrThrow({
      where: { sessionToken: token },
    });
    expect(row.expires.valueOf()).toBeGreaterThan(Date.now() + 29 * 86_400_000);
  });

  it('déconnexion : session supprimée, cookie effacé', async () => {
    const cookie = await sessionOf(JOUEUSE);
    const res = await call('/api/auth/signout', { method: 'POST', cookie });
    expect(res.status).toBe(200);
    expect(res.headers.get('Set-Cookie')).toMatch(/authjs\.session-token=;/);
    const after = await call('/api/auth/session', { cookie });
    expect(await after.json()).toBeNull();
  });
});

describe('connexion Google', () => {
  /** Aller chez Google, puis retour avec `code`, en gardant les cookies. */
  const signIn = async (
    callbackUrl?: string,
    tamper?: (s: string) => string,
  ) => {
    const start = await call(
      `/api/auth/signin/google${callbackUrl ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ''}`,
    );
    expect(start.status).toBe(302);
    const location = new URL(start.headers.get('Location') ?? '');
    expect(location.origin).toBe('https://accounts.google.test');
    expect(location.searchParams.get('redirect_uri')).toBe(
      'http://localhost/api/auth/callback/google',
    );
    const cookies = start.headers
      .getSetCookie()
      .map((line) => line.split(';')[0])
      .join('; ');
    const state = location.searchParams.get('state') ?? '';
    return call(
      `/api/auth/callback/google?code=le-code&state=${tamper ? tamper(state) : state}`,
      { cookie: cookies },
    );
  };

  const sessionCookieOf = (res: Response) =>
    res.headers
      .getSetCookie()
      .find(
        (line) =>
          line.startsWith('authjs.session-token=') &&
          !line.startsWith('authjs.session-token=;'),
      )
      ?.split(';')[0];

  it('adresse whitelistée (casse ignorée) : compte créé, lié, connecté', async () => {
    await prisma.whitelist.create({ data: { email: 'nouvelle@exemple.fr' } });
    google.next = {
      sub: 'google-nouvelle',
      email: 'Nouvelle@Exemple.fr',
      name: 'Nouvelle',
      picture: 'https://exemple.fr/photo.png',
    };

    const res = await signIn('/sheet/abc');
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('/sheet/abc');
    const cookie = sessionCookieOf(res);
    expect(cookie).toBeDefined();

    const session = await (await call('/api/auth/session', { cookie })).json();
    expect(session.user).toMatchObject({
      name: 'Nouvelle',
      email: 'Nouvelle@Exemple.fr',
      image: 'https://exemple.fr/photo.png',
      role: 'USER',
    });
    const account = await prisma.account.findUniqueOrThrow({
      where: {
        provider_providerAccountId: {
          provider: 'google',
          providerAccountId: 'google-nouvelle',
        },
      },
    });
    expect(account).toMatchObject({
      userId: session.user.id,
      type: 'oidc',
      access_token: 'access',
      token_type: 'bearer',
    });

    // Un pseudo remplace le nom Google, et la connexion suivante le garde.
    const renamed = await call('/api/me', {
      cookie,
      method: 'PATCH',
      body: { name: 'Lune rousse' },
    });
    expect(renamed.status).toBe(200);

    // Deuxième connexion : le même utilisateur, pas un nouveau.
    const again = await signIn();
    const next = await call('/api/auth/session', {
      cookie: sessionCookieOf(again),
    });
    expect((await next.json()).user.name).toBe('Lune rousse');
    expect(again.headers.get('Location')).toBe('/');
    expect(
      await prisma.user.count({ where: { email: 'Nouvelle@Exemple.fr' } }),
    ).toBe(1);
  });

  it('adresse hors whitelist : /?error=AccessDenied, aucun compte créé', async () => {
    google.next = { sub: 'google-intrus', email: 'intrus@exemple.fr' };
    const res = await signIn();
    expect(res.headers.get('Location')).toBe('/?error=AccessDenied');
    expect(sessionCookieOf(res)).toBeUndefined();
    expect(
      await prisma.user.count({ where: { email: 'intrus@exemple.fr' } }),
    ).toBe(0);
  });

  it('adresse déjà prise par un autre compte : refus, comme Auth.js', async () => {
    await prisma.whitelist.create({
      data: { email: 'joueur@test.oniria.invalid' },
    });
    google.next = { sub: 'google-autre', email: 'joueur@test.oniria.invalid' };
    const res = await signIn();
    expect(res.headers.get('Location')).toBe('/?error=OAuthAccountNotLinked');
  });

  it('état falsifié ou échec chez Google : /?error=OAuthCallbackError', async () => {
    google.next = { sub: 'google-nouvelle', email: 'nouvelle@exemple.fr' };
    const tampered = await signIn(undefined, (state) => `${state}x`);
    expect(tampered.headers.get('Location')).toBe('/?error=OAuthCallbackError');

    google.next = null;
    const failed = await signIn();
    expect(failed.headers.get('Location')).toBe('/?error=OAuthCallbackError');
  });

  it('ne renvoie jamais vers un autre site après connexion', async () => {
    google.next = { sub: 'google-nouvelle', email: 'nouvelle@exemple.fr' };
    const res = await signIn('https://ailleurs.example/piege');
    expect(res.headers.get('Location')).toBe('/');
  });
});

describe('connexion de test', () => {
  it('404 si elle n’est pas activée', async () => {
    delete process.env.ENABLE_TEST_LOGIN;
    expect((await call('/api/test-login?as=mj')).status).toBe(404);
  });

  it('ouvre une session pour le compte demandé', async () => {
    process.env.ENABLE_TEST_LOGIN = 'true';
    try {
      expect((await call('/api/test-login?as=inconnu')).status).toBe(400);
      const res = await call('/api/test-login?as=joueuse');
      expect(res.status).toBe(307);
      const cookie = res.headers.get('Set-Cookie')?.split(';')[0];
      const session = await (
        await call('/api/auth/session', { cookie })
      ).json();
      expect(session.user.id).toBe(JOUEUSE);
    } finally {
      delete process.env.ENABLE_TEST_LOGIN;
    }
  });
});

describe('droits', () => {
  it('401 sans session', async () => {
    for (const path of [
      '/api/sheets',
      '/api/catalog',
      '/api/teams',
      '/api/whitelist',
      '/api/me/preferences',
    ]) {
      const res = await call(path);
      expect(res.status, path).toBe(401);
      expect(await res.json()).toEqual({ error: 'Non connecté.' });
    }
  });

  it('403 pour modifier ou supprimer la fiche d’un autre', async () => {
    const { id } = await sheetOf(JOUEUSE);
    const patch = await call(`/api/sheets/${id}`, {
      as: JOUEUR,
      method: 'PATCH',
      body: { name: 'Volée' },
    });
    expect(patch.status).toBe(403);
    expect(await patch.json()).toEqual({
      error: "Cette fiche ne t'appartient pas.",
    });
    const del = await call(`/api/sheets/${id}`, {
      as: JOUEUR,
      method: 'DELETE',
    });
    expect(del.status).toBe(403);
  });

  it('403 sur les tables et la whitelist pour un joueur', async () => {
    for (const path of ['/api/teams', '/api/whitelist']) {
      const res = await call(path, { as: JOUEUR });
      expect(res.status, path).toBe(403);
      expect(await res.json()).toEqual({ error: 'Réservé aux MJ.' });
    }
  });

  it('404 pour une fiche ou une table introuvable', async () => {
    const sheet = await call('/api/sheets/inconnue', { as: JOUEUR });
    expect(sheet.status).toBe(404);
    expect(await sheet.json()).toEqual({ error: 'Fiche introuvable.' });
    const team = await call('/api/teams/inconnue', { as: MJ });
    expect(team.status).toBe(404);
    expect((await call('/api/inconnue', { as: MJ })).status).toBe(404);
  });

  it('le MJ modifie la fiche d’un autre', async () => {
    const { id } = await sheetOf(JOUEUR);
    const res = await call(`/api/sheets/${id}`, {
      as: MJ,
      method: 'PATCH',
      body: { notes: 'Vu par le MJ.' },
    });
    expect(res.status).toBe(200);
    expect((await res.json()).notes).toBe('Vu par le MJ.');
  });
});

describe('fiches', () => {
  it('liste, création, lecture, modification, suppression', async () => {
    const list = await (await call('/api/sheets', { as: JOUEUSE })).json();
    expect(list.own.length).toBeGreaterThan(0);

    const created = await (
      await call('/api/sheets', {
        as: JOUEUSE,
        method: 'POST',
        body: { name: '  Iris  ' },
      })
    ).json();
    expect(created).toMatchObject({
      name: 'Iris',
      userId: JOUEUSE,
      aspect: null,
    });

    const read = await call(`/api/sheets/${created.id}`, { as: JOUEUR });
    expect(read.status).toBe(200);
    expect((await read.json()).name).toBe('Iris');

    const patched = await call(`/api/sheets/${created.id}`, {
      as: JOUEUSE,
      method: 'PATCH',
      body: { name: '' },
    });
    expect((await patched.json()).name).toBe('Sans nom');

    const item = await call(`/api/sheets/${created.id}/amee`, {
      as: JOUEUSE,
      method: 'POST',
      body: { name: 'Peur du noir' },
    });
    expect(item.status).toBe(200);
    expect((await item.json()).name).toBe('Peur du noir');

    const del = await call(`/api/sheets/${created.id}`, {
      as: JOUEUSE,
      method: 'DELETE',
    });
    expect(del.status).toBe(200);
    expect(await del.json()).toBeNull();
    expect(
      (await call(`/api/sheets/${created.id}`, { as: JOUEUSE })).status,
    ).toBe(404);
  });

  it('fiche cachée : introuvable pour les joueurs, sauf partage', async () => {
    const create = async (as: string, body: object) =>
      (await call('/api/sheets', { as, method: 'POST', body })).json();
    const share = (body: object, as = MJ) =>
      call(`/api/sheets/${id}/sharing`, { as, method: 'PUT', body });
    const pdfStatus = async (as: string) =>
      (await call(`/api/sheets/${id}/pdf`, { as })).status;
    /** Ce que voit `as` : liste, fiche et page, toujours d'accord. */
    const sees = async (as: string) => {
      const list = await (await call('/api/sheets', { as })).json();
      const seen = [
        [...list.own, ...list.others].some((s) => s.id === id),
        (await call(`/api/sheets/${id}`, { as })).status === 200,
        (await call(`/sheet/${id}`, { as })).status === 200,
      ];
      expect(new Set(seen).size, seen.join()).toBe(1);
      // Le PDF suit : refusé ici ; composé dans le test suivant (lent).
      if (!seen[0]) expect(await pdfStatus(as)).toBe(404);
      return seen[0];
    };
    const visibility = async (as: string) => {
      const list = await (await call('/api/sheets', { as })).json();
      return [...list.own, ...list.others].find((s) => s.id === id)?.visibility;
    };

    // Un joueur ne crée pas de fiche cachée, et ne cache pas la sienne.
    const own = await create(JOUEUSE, { name: 'Ouverte', hidden: true });
    expect(own.hidden).toBe(false);
    await call(`/api/sheets/${own.id}`, {
      as: JOUEUSE,
      method: 'PATCH',
      body: { hidden: true },
    });
    expect((await call(`/api/sheets/${own.id}`, { as: JOUEUR })).status).toBe(
      200,
    );

    const { id, hidden } = await create(MJ, { name: 'Traître', hidden: true });
    expect(hidden).toBe(true);
    expect(await sees(MJ)).toBe(true);
    expect(await sees(JOUEUSE)).toBe(false);
    expect(await visibility(MJ)).toBe('hidden');

    // Ni la modification ni le partage ne révèlent qu'elle existe.
    const patch = await call(`/api/sheets/${id}`, {
      as: JOUEUSE,
      method: 'PATCH',
      body: { name: 'Vue' },
    });
    expect(patch.status).toBe(404);
    expect((await share({ hidden: false }, JOUEUSE)).status).toBe(403);
    expect(
      (await call(`/api/sheets/${id}/sharing`, { as: JOUEUSE })).status,
    ).toBe(403);

    // Un autre MJ la voit sans partage.
    await prisma.user.create({
      data: { id: 'autre-mj', name: 'Autre MJ', role: 'ADMIN' },
    });
    expect(await sees('autre-mj')).toBe(true);

    // Par joueur : lecture seule.
    const saved = await (
      await share({ hidden: true, userIds: [JOUEUSE, 'parti'] })
    ).json();
    expect(saved).toMatchObject({
      hidden: true,
      userIds: [JOUEUSE],
      teamIds: [],
    });
    expect(saved.users.map((u: { id: string }) => u.id)).not.toContain(MJ);
    expect(await sees(JOUEUSE)).toBe(true);
    expect(await sees(JOUEUR)).toBe(false);
    expect(await visibility(MJ)).toBe('shared');
    expect(await visibility(JOUEUSE)).toBeNull();
    expect(
      (await call(`/api/sheets/${id}`, { as: JOUEUSE, method: 'DELETE' }))
        .status,
    ).toBe(403);

    // Par table : qui y a un personnage, tant qu'il y est.
    const member = await create(JOUEUR, { name: 'Membre' });
    const team = await prisma.team.create({
      data: { name: 'Complices', members: { connect: { id: member.id } } },
    });
    await share({ hidden: true, teamIds: [team.id] });
    expect(await sees(JOUEUR)).toBe(true);
    expect(await sees(JOUEUSE)).toBe(false);
    await call(`/api/teams/${team.id}/members/${member.id}`, {
      as: MJ,
      method: 'DELETE',
    });
    expect(await sees(JOUEUR)).toBe(false);

    // À tous, puis cachée de nouveau : l'ancien partage est oublié.
    await share({ hidden: false, userIds: [JOUEUSE] });
    expect(await sees(JOUEUR)).toBe(true);
    await share({ hidden: true });
    expect(await sees(JOUEUSE)).toBe(false);

    for (const body of [
      {},
      { hidden: 'oui' },
      { hidden: true, userIds: 'x' },
    ]) {
      expect((await share(body)).status).toBe(400);
    }
    expect(
      (
        await call('/api/sheets/inconnue/sharing', {
          as: MJ,
          method: 'PUT',
          body: { hidden: true },
        })
      ).status,
    ).toBe(404);

    // Les autres tests repartent des données d'origine.
    await prisma.team.delete({ where: { id: team.id } });
    await prisma.sheet.deleteMany({
      where: { id: { in: [id, own.id, member.id] } },
    });
    await prisma.user.delete({ where: { id: 'autre-mj' } });
  });

  it('fiche cachée : le PDF s’exporte pour qui la voit', async () => {
    const { id } = await prisma.sheet.create({
      data: {
        name: 'Partagée',
        hidden: true,
        user: { connect: { id: MJ } },
        sharedUsers: { connect: { id: JOUEUSE } },
      },
    });
    const pdf = await call(`/api/sheets/${id}/pdf`, { as: JOUEUSE });
    expect(pdf.status).toBe(200);
    expect(pdf.headers.get('Content-Type')).toBe('application/pdf');
    await prisma.sheet.delete({ where: { id } });
  }, 30_000);

  it('compétences : prérequis en groupes, prérequis écrit réservé au MJ', async () => {
    const skill = (
      name: string,
      degree: 'BASE' | 'TECHNIQUE' | 'SEQUENCE',
      extra = {},
    ) =>
      prisma.skill.create({
        data: { name, category: 'Essai', type: 'MARTIAL', degree, ...extra },
      });
    const base = await skill('Base essai', 'BASE');
    const left = await skill('Gauche', 'TECHNIQUE');
    const right = await skill('Droite', 'TECHNIQUE');
    const sequence = await skill('Gauche-droite', 'SEQUENCE');
    const mentor = await skill('Palier essai', 'TECHNIQUE', {
      requirement: 'Mentor',
    });
    await prisma.skillPrerequisite.createMany({
      data: [
        { skillId: left.id, prerequisiteId: base.id, group: 0 },
        { skillId: right.id, prerequisiteId: base.id, group: 0 },
        // Un enchaînement : les deux techniques (un groupe chacune).
        { skillId: sequence.id, prerequisiteId: left.id, group: 0 },
        { skillId: sequence.id, prerequisiteId: right.id, group: 1 },
      ],
    });

    // Une fiche en création : rien à payer.
    const sheet = await (
      await call('/api/sheets', {
        as: JOUEUSE,
        method: 'POST',
        body: { name: 'Essai' },
      })
    ).json();
    const add = (skillId: string, as = JOUEUSE) =>
      call(`/api/sheets/${sheet.id}/skills`, {
        as,
        method: 'POST',
        body: { skillId },
      });

    for (const id of [base.id, left.id]) {
      expect((await add(id)).status).toBe(200);
    }
    const early = await add(sequence.id);
    expect(early.status).toBe(400);
    expect((await early.json()).error).toMatch(/Droite/);
    expect((await add(right.id)).status).toBe(200);
    expect((await add(sequence.id)).status).toBe(200);

    // Une technique dont l'enchaînement dépend ne se retire pas.
    const owned = await prisma.sheetSkill.findFirstOrThrow({
      where: { sheetId: sheet.id, skillId: right.id },
    });
    const blocked = await call(`/api/sheets/${sheet.id}/skills/${owned.id}`, {
      as: JOUEUSE,
      method: 'DELETE',
    });
    expect(blocked.status).toBe(409);
    expect((await blocked.json()).error).toMatch(/Gauche-droite/);

    // Prérequis écrit : le MJ seul.
    const denied = await add(mentor.id);
    expect(denied.status).toBe(403);
    expect((await denied.json()).error).toMatch(/Mentor/);
    expect((await add(mentor.id, MJ)).status).toBe(200);
  });

  it('JSON invalide : 400', async () => {
    const { id } = await sheetOf(JOUEUSE);
    const res = await app.request(`/api/sheets/${id}`, {
      method: 'PATCH',
      headers: {
        Cookie: await sessionOf(JOUEUSE),
        'Content-Type': 'application/json',
      },
      body: '{',
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'JSON invalide.' });
  });

  it('XP : le MJ attribue, le joueur non', async () => {
    const { id } = await sheetOf(JOUEUR);
    const denied = await call(`/api/sheets/${id}/xp`, {
      as: JOUEUR,
      method: 'POST',
      body: { feel: 1 },
    });
    expect(denied.status).toBe(403);
    const granted = await call(`/api/sheets/${id}/xp`, {
      as: MJ,
      method: 'POST',
      body: { feel: 1, label: 'Séance' },
    });
    expect(granted.status).toBe(200);
    const state = await granted.json();
    expect(
      state.xpEntries.some((e: { label: string }) => e.label === 'Séance'),
    ).toBe(true);
  });

  it('XP : la validation suit la répartition choisie', async () => {
    const created = await call('/api/sheets', {
      as: JOUEUSE,
      method: 'POST',
      body: { name: 'Répartition' },
    });
    const { id } = await created.json();
    const url = `/api/sheets/${id}`;
    await call(url, {
      as: JOUEUSE,
      method: 'PATCH',
      // Une fiche neuve a 25 partout : seules Force et Volonté coûtent ici.
      body: {
        ...Object.fromEntries(STAT_KEYS.map((key) => [key, 0])),
        strength: 10,
        will: 10,
      },
    });
    await call(`${url}/xp`, {
      as: MJ,
      method: 'POST',
      body: { feel: 500, learn: 500, live: 500, label: 'Création' },
    });
    const validate = (splits: unknown) =>
      call(`${url}/xp/validate`, {
        as: JOUEUSE,
        method: 'POST',
        body: { xp: { splits } },
      });

    const refused = await validate({ body: { live: 1 } });
    expect(refused.status).toBe(400);
    expect((await refused.json()).error).toMatch(/^Le Corps : La répartition/);

    const { xpEntries, unlocked } = await (
      await call(url, { as: JOUEUSE })
    ).json();
    expect(unlocked).toHaveLength(8);
    expect(xpEntries).toHaveLength(1);

    const accepted = await validate({
      body: { feel: 4, live: 6 },
      soul: { learn: 10 },
    });
    expect(accepted.status).toBe(200);
    const state = await accepted.json();
    expect(state.unlocked).toEqual([]);
    expect(
      state.xpEntries.filter((e: { kind: string }) => e.kind === 'SPEND'),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          target: 'char:strength',
          feel: 4,
          learn: 0,
          live: 6,
        }),
        expect.objectContaining({
          target: 'char:will',
          feel: 0,
          learn: 10,
          live: 0,
        }),
      ]),
    );
  });

  it('XP : sans corps, la validation paie la répartition proposée', async () => {
    const created = await call('/api/sheets', {
      as: JOUEUSE,
      method: 'POST',
      body: { name: 'Sans choix' },
    });
    const { id } = await created.json();
    await call(`/api/sheets/${id}/xp`, {
      as: MJ,
      method: 'POST',
      body: { feel: 120, live: 700, label: 'Création' },
    });
    const res = await call(`/api/sheets/${id}/xp/validate`, {
      as: JOUEUSE,
      method: 'POST',
    });
    expect(res.status).toBe(200);
    const { unlocked, xpEntries } = await res.json();
    expect(unlocked).toEqual([]);
    // 12 caractères à 25 : 300 XP, dont tout l'Éprouver.
    expect(xpTotals(xpEntries).left).toEqual({ feel: 0, learn: 0, live: 520 });
  });

  it('export PDF d’une fiche', async () => {
    const { id } = await sheetOf(JOUEUSE);
    const res = await call(`/api/sheets/${id}/pdf`, { as: JOUEUR });
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/pdf');
    expect(res.headers.get('Content-Disposition')).toMatch(/attachment/);
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    expect(Number(res.headers.get('Content-Length'))).toBe(bytes.byteLength);
  }, 60_000);
});

describe('tables', () => {
  it('création, membres, XP de table, suppression', async () => {
    const team = await (
      await call('/api/teams', {
        as: MJ,
        method: 'POST',
        body: { name: 'La Lune' },
      })
    ).json();
    expect(team.name).toBe('La Lune');

    const { id: sheetId } = await sheetOf(JOUEUSE);
    const added = await call(`/api/teams/${team.id}/members`, {
      as: MJ,
      method: 'POST',
      body: { sheetId },
    });
    expect(added.status).toBe(200);

    const read = await (await call(`/api/teams/${team.id}`, { as: MJ })).json();
    expect(read.members.map((m: { id: string }) => m.id)).toEqual([sheetId]);

    const xp = await call(`/api/teams/${team.id}/xp`, {
      as: MJ,
      method: 'POST',
      body: { live: 1 },
    });
    expect(await xp.json()).toEqual({ count: 1 });

    const removed = await call(`/api/teams/${team.id}/members/${sheetId}`, {
      as: MJ,
      method: 'DELETE',
    });
    expect(removed.status).toBe(200);

    const del = await call(`/api/teams/${team.id}`, {
      as: MJ,
      method: 'DELETE',
    });
    expect(del.status).toBe(200);
    expect((await call(`/api/teams/${team.id}`, { as: MJ })).status).toBe(404);
  });
});

describe('whitelist', () => {
  it('chaque adresse avec le pseudo et les fiches de son compte', async () => {
    const user = await prisma.user.create({
      data: { name: 'Dame Brume', email: 'Brume@Exemple.fr' },
    });
    await prisma.sheet.createMany({
      data: [
        { userId: user.id, name: 'Lyse', createdAt: new Date(1) },
        // Cachée aux joueurs, pas au MJ.
        { userId: user.id, name: 'Corwin', hidden: true },
      ],
    });
    await prisma.whitelist.createMany({
      data: [{ email: 'brume@exemple.fr' }, { email: 'inconnue@exemple.fr' }],
    });
    try {
      const list = await (await call('/api/whitelist', { as: MJ })).json();
      const find = (email: string) =>
        list.find((e: { email: string }) => e.email === email);
      expect(find('brume@exemple.fr').user).toEqual({
        id: user.id,
        name: 'Dame Brume',
        sheets: [
          expect.objectContaining({ name: 'Lyse' }),
          expect.objectContaining({ name: 'Corwin' }),
        ],
      });
      expect(find('inconnue@exemple.fr').user).toBeNull();
    } finally {
      await prisma.user.delete({ where: { id: user.id } });
      await prisma.whitelist.deleteMany({
        where: { email: { in: ['brume@exemple.fr', 'inconnue@exemple.fr'] } },
      });
    }
  });

  it('ajout normalisé, doublon refusé (409), suppression', async () => {
    const added = await call('/api/whitelist', {
      as: MJ,
      method: 'POST',
      body: { email: '  Ami@Exemple.FR ' },
    });
    expect(added.status).toBe(200);
    const row = await added.json();
    expect(row.email).toBe('ami@exemple.fr');

    const dup = await call('/api/whitelist', {
      as: MJ,
      method: 'POST',
      body: { email: 'ami@exemple.fr' },
    });
    expect(dup.status).toBe(409);

    const bad = await call('/api/whitelist', {
      as: MJ,
      method: 'POST',
      body: { email: 'pas-une-adresse' },
    });
    expect(bad.status).toBe(400);

    const del = await call(`/api/whitelist/${row.id}`, {
      as: MJ,
      method: 'DELETE',
    });
    expect(del.status).toBe(200);
  });
});

describe('catalogue, propriétés, réglages', () => {
  it('catalogue pour toute personne connectée', async () => {
    const res = await call('/api/catalog', { as: JOUEUR });
    expect(res.status).toBe(200);
    expect(Object.keys(await res.json()).length).toBeGreaterThan(0);
  });

  it('propriété : un joueur lit, seul le MJ ajoute', async () => {
    expect((await call('/api/properties', { as: JOUEUR })).status).toBe(200);
    const denied = await call('/api/properties', {
      as: JOUEUR,
      method: 'POST',
      body: { name: 'Lourde' },
    });
    expect(denied.status).toBe(403);
    const created = await call('/api/properties', {
      as: MJ,
      method: 'POST',
      body: { name: 'Lourde' },
    });
    expect((await created.json()).name).toBe('Lourde');
  });

  it('catalogue d’équipement : le MJ crée, modifie, retire', async () => {
    const body = {
      kind: 'MELEE',
      category: 'Épées',
      name: 'Épée bâtarde',
      data: {
        damage: 5,
        bulk: -10,
        prerequisite_stat: 'strength',
        prerequisite_value: 50,
        prerequisite_value_alt: 30,
        equipped: false,
      },
    };
    const denied = await call('/api/equipment-models', {
      as: JOUEUR,
      method: 'POST',
      body,
    });
    expect(denied.status).toBe(403);

    const created = await call('/api/equipment-models', {
      as: MJ,
      method: 'POST',
      body,
    });
    expect(created.status).toBe(200);
    const model = await created.json();
    // L'état porté ne vient pas du modèle ; l'encombrement compte en positif.
    expect(model.data).toEqual({
      damage: 5,
      bulk: 10,
      prerequisite_stat: 'strength',
      prerequisite_value: 50,
      prerequisite_value_alt: 30,
    });

    const again = await call('/api/equipment-models', {
      as: MJ,
      method: 'POST',
      body,
    });
    expect(again.status).toBe(409);
    const wrong = await call('/api/equipment-models', {
      as: MJ,
      method: 'POST',
      body: { ...body, name: 'Autre', data: { damage: 'beaucoup' } },
    });
    expect(wrong.status).toBe(400);

    const patched = await call(`/api/equipment-models/${model.id}`, {
      as: MJ,
      method: 'PATCH',
      body: { data: { damage: 6 } },
    });
    expect((await patched.json()).data).toEqual({ damage: 6 });

    const catalog = await (await call('/api/catalog', { as: JOUEUR })).json();
    expect(
      catalog.equipmentModels.map((m: { name: string }) => m.name),
    ).toContain('Épée bâtarde');

    const removed = await call(`/api/equipment-models/${model.id}`, {
      as: MJ,
      method: 'DELETE',
    });
    expect(removed.status).toBe(200);
    expect(
      (
        await call(`/api/equipment-models/${model.id}`, {
          as: MJ,
          method: 'DELETE',
        })
      ).status,
    ).toBe(404);
  });

  it('catalogue de règles : le MJ écrit, sans casser les fiches', async () => {
    const as = MJ;
    const write = (method: string, path: string, body?: object, who = MJ) =>
      call(`/api/${path}`, { as: who, method, ...(body ? { body } : {}) });
    const made = async (path: string, body: object) => {
      const response = await write('POST', path, body);
      expect(response.status, path).toBe(200);
      return response.json();
    };
    const status = async (...args: Parameters<typeof write>) =>
      (await write(...args)).status;
    const { id: sheetId } = await (
      await write('POST', 'sheets', { name: 'Témoin' }, JOUEUSE)
    ).json();
    const own = (collection: string, body: object) =>
      write('POST', `sheets/${sheetId}/${collection}`, body, JOUEUSE);

    // Les joueurs n'écrivent nulle part.
    for (const path of [
      'skills',
      'potentials',
      'potential-types',
      'corpus-types',
      'golem-parts',
      'aspects',
    ]) {
      expect(await status('POST', path, { name: 'X' }, JOUEUSE), path).toBe(
        403,
      );
      expect(await status('PATCH', `${path}/x`, { name: 'X' }, JOUEUSE)).toBe(
        403,
      );
      expect(await status('DELETE', `${path}/x`, undefined, JOUEUSE)).toBe(403);
      expect(await status('POST', path, { name: ' ' }), path).toBe(400);
      expect(await status('DELETE', `${path}/x`), path).toBe(404);
    }

    // Compétences : prérequis en groupes, doublon, boucle.
    const skill = (name: string, more: object = {}) => ({
      type: 'GENERAL',
      degree: 'BASE',
      category: 'Essais',
      name,
      ...more,
    });
    const base = await made('skills', skill('Une'));
    const other = await made('skills', skill('Deux'));
    const top = await made(
      'skills',
      skill('Trois', { degree: 'PRINCIPLE', requires: [[base.id, other.id]] }),
    );
    expect(top.requires).toHaveLength(2);
    expect(await status('POST', 'skills', skill('Une'))).toBe(409);
    expect(
      await status('PATCH', `skills/${base.id}`, { requires: [[top.id]] }),
    ).toBe(200); // Par « Deux », on y arrive encore.
    expect(
      await status('PATCH', `skills/${other.id}`, { requires: [[top.id]] }),
    ).toBe(400);
    expect(
      await status('PATCH', `skills/${top.id}`, {
        requires: [[base.id], [base.id]],
      }),
    ).toBe(400);
    expect(
      await status('PATCH', `skills/${top.id}`, { requires: [['parti']] }),
    ).toBe(400);
    await write('PATCH', `skills/${base.id}`, { requires: [] });
    // Un refus ne laisse rien à moitié écrit.
    const kept = await prisma.skillPrerequisite.count({
      where: { skillId: top.id },
    });
    expect(kept).toBe(2);

    // Sur une fiche : le nom change, pas le prix ; et elle y reste.
    expect((await own('skills', { skillId: base.id })).status).toBe(200);
    expect(
      await status('PATCH', `skills/${base.id}`, {
        name: 'Un',
        degree: 'BASE',
      }),
    ).toBe(200);
    const priced = await write('PATCH', `skills/${base.id}`, {
      degree: 'MASTERY',
    });
    expect(priced.status).toBe(409);
    expect((await priced.json()).error).toContain('Témoin');
    expect(await status('DELETE', `skills/${base.id}`)).toBe(409);
    // Demandée par une autre : la supprimer ouvrirait « Trois » à tous.
    expect(await status('DELETE', `skills/${other.id}`)).toBe(409);
    expect(await status('DELETE', `skills/${top.id}`)).toBe(200);
    expect(await status('DELETE', `skills/${other.id}`)).toBe(200);

    // Spyrée : la catégorie naît et disparaît avec ses types.
    const type = await made('potential-types', {
      name: 'Type essai',
      category: 'Catégorie essai',
    });
    const potential = await made('potentials', {
      name: 'Potentiel essai',
      typeId: type.id,
    });
    expect(await status('POST', 'potentials', { name: 'Y', typeId: 'x' })).toBe(
      400,
    );
    expect(await status('DELETE', `potential-types/${type.id}`)).toBe(409);
    expect(
      (await own('spyree', { potentialId: potential.id, level: 1 })).status,
    ).toBe(200);
    expect(await status('DELETE', `potentials/${potential.id}`)).toBe(409);

    // Corpus et propriétés : même garde.
    const corpus = await made('corpus-types', { name: 'Corpus essai' });
    expect((await own('corpus', { typeId: corpus.id })).status).toBe(200);
    expect(await status('DELETE', `corpus-types/${corpus.id}`)).toBe(409);
    const property = await made('properties', { name: 'Essayée' });
    expect(
      (await own('armors', { name: 'Cotte', properties: [property.id] }))
        .status,
    ).toBe(200);
    expect(await status('DELETE', `properties/${property.id}`)).toBe(409);
    await made('properties', { name: 'Autre essai' }).then(async (p) => {
      expect(
        await status('PATCH', `properties/${p.id}`, { name: 'ESSAYÉE' }),
      ).toBe(409);
      expect(await status('DELETE', `properties/${p.id}`)).toBe(200);
    });

    // Aspects : de simples propositions.
    const aspect = await made('aspects', { name: 'Errant' });
    const catalog = await (await call('/api/catalog', { as })).json();
    expect(catalog.aspects).toContainEqual(aspect);
    expect(await status('DELETE', `aspects/${aspect.id}`)).toBe(200);

    // La fiche partie, tout se supprime.
    expect(await status('DELETE', `sheets/${sheetId}`)).toBe(200);
    for (const path of [
      `skills/${base.id}`,
      `potentials/${potential.id}`,
      `potential-types/${type.id}`,
      `corpus-types/${corpus.id}`,
      `properties/${property.id}`,
    ]) {
      expect(await status('DELETE', path), path).toBe(200);
    }
    expect(
      await prisma.potentialCategory.count({
        where: { name: 'Catégorie essai' },
      }),
    ).toBe(0);
  });

  it('catalogue : sortilèges et golems, jusqu’à la fiche', async () => {
    const property = await prisma.property.create({ data: { name: 'Lourde' } });
    const { id } = await (
      await call('/api/sheets', {
        as: JOUEUSE,
        method: 'POST',
        body: { name: 'Mage' },
      })
    ).json();
    const cases = [
      {
        kind: 'SPELL',
        collection: 'spells',
        data: { incantation: 'Mots', targeting: 'Soi', effect: 'a\nb' },
      },
      {
        kind: 'GOLEM',
        collection: 'golems',
        data: {
          kind: 'SPIRIT',
          artefacts: ['Bague', 'Clef'],
          consciences: ['Prudence'],
        },
      },
    ];
    for (const { kind, collection, data } of cases) {
      const created = await call('/api/equipment-models', {
        as: MJ,
        method: 'POST',
        body: {
          kind,
          category: 'Divers',
          name: 'Essai',
          // Ni champ d'une autre liste, ni propriété d'équipement.
          data: { ...data, damage: 5 },
          properties: [property.id],
        },
      });
      expect(created.status).toBe(200);
      const model = await created.json();
      expect(model).toMatchObject({ kind, data, properties: [] });
      expect(model.data).toEqual(data);

      const item = await call(`/api/sheets/${id}/${collection}`, {
        as: JOUEUSE,
        method: 'POST',
        body: itemFromModel(model),
      });
      expect(item.status).toBe(200);
      expect(await item.json()).toMatchObject({ name: 'Essai', ...data });
      await prisma.equipmentModel.delete({ where: { id: model.id } });
    }
    await prisma.sheet.delete({ where: { id } });
    await prisma.property.delete({ where: { id: property.id } });
  });

  it('golems : éléments du catalogue, équipement lié', async () => {
    const send = async (
      method: string,
      path: string,
      body?: unknown,
      as = MJ,
    ) => {
      const res = await call(`/api/${path}`, { as, method, body });
      return { status: res.status, body: await res.json() };
    };
    const sheet = async (name: string) =>
      (await send('POST', 'sheets', { name }, JOUEUSE)).body.id as string;
    const mine = await sheet('Golemancienne');
    const other = await sheet('Voisine');
    const add = (id: string, collection: string, body: unknown) =>
      send('POST', `sheets/${id}/${collection}`, body, JOUEUSE);

    const { body: part } = await send('POST', 'golem-parts', {
      kind: 'ARTEFACT',
      name: 'Sceau',
      description: 'Brille.',
    });
    // Même nom dans la même liste : refusé ; dans une autre : accepté.
    const twin = { kind: 'ARTEFACT', name: 'sceau' };
    expect((await send('POST', 'golem-parts', twin)).status).toBe(409);
    const heart = await send('POST', 'golem-parts', { ...twin, kind: 'HEART' });
    expect(heart.status).toBe(200);
    expect(
      (await send('POST', 'golem-parts', { kind: 'AILE', name: 'X' })).status,
    ).toBe(400);

    const { body: golem } = await add(mine, 'golems', {
      name: 'Veilleur',
      artefacts: ['Sceau', 'Anneau'],
    });
    expect(golem).toMatchObject({ kind: 'SOUL', hearts: [], consciences: [] });
    const { body: foreign } = await add(other, 'golems', { name: 'Autre' });
    const six = { artefacts: ['1', '2', '3', '4', '5', '6'] };
    const golemPath = `sheets/${mine}/golems/${golem.id}`;
    expect((await send('PATCH', golemPath, six, JOUEUSE)).status).toBe(400);

    // Lié à un golem de la même fiche seulement.
    for (const collection of ['meleeWeapons', 'rangeWeapons', 'armors']) {
      const linked = await add(mine, collection, { golemId: golem.id });
      expect(linked.body, collection).toMatchObject({ golemId: golem.id });
      expect(
        (await add(mine, collection, { golemId: foreign.id })).status,
      ).toBe(400);
    }

    // Le nouveau nom suit ; déjà écrit à la main, il ne se répète pas.
    const partPath = `golem-parts/${part.id}`;
    await send('PATCH', partPath, { name: 'anneau' });
    const read = async () =>
      (await send('GET', `sheets/${mine}`, undefined, JOUEUSE)).body;
    expect((await read()).golems[0].artefacts).toEqual(['anneau']);
    const used = await send('DELETE', partPath);
    expect(used.status).toBe(409);
    expect(used.body.error).toContain('Golemancienne');

    // Sans son golem, l'équipement reste.
    await send('DELETE', golemPath, undefined, JOUEUSE);
    const after = await read();
    expect(after.golems).toEqual([]);
    expect(after.meleeWeapons).toMatchObject([{ golemId: null }]);
    expect(await send('DELETE', partPath)).toMatchObject({ status: 200 });
    await prisma.golemPart.deleteMany();
    await prisma.sheet.deleteMany({ where: { id: { in: [mine, other] } } });
  });

  it('tables aléatoires : au MJ seul, plages sans trou, liens', async () => {
    const send = (method: string, path = '', body?: object, as = MJ) =>
      call(`/api/random-tables${path}`, { as, method, ...(body && { body }) });

    // Un joueur n'y accède par aucun chemin.
    for (const [method, path] of [
      ['GET', ''],
      ['POST', ''],
      ['PATCH', '/x'],
      ['DELETE', '/x'],
    ]) {
      const body = method === 'GET' ? undefined : {};
      expect((await send(method, path, body, JOUEUSE)).status, method).toBe(
        403,
      );
      expect(
        (await call(`/api/random-tables${path}`, { method, body })).status,
      ).toBe(401);
    }
    const { id: sheetId } = await sheetOf(JOUEUSE);
    for (const path of [
      '/api/catalog',
      `/api/sheets/${sheetId}`,
      `/api/page-data?path=/sheet/${sheetId}`,
      '/api/page-data?path=/',
      '/api/page-data?path=/catalogue',
    ]) {
      const text = await (await call(path, { as: JOUEUSE })).text();
      expect(text, path).not.toMatch(/random|Rencontres en route/i);
    }

    // Une entrée par face à la création.
    const table = await (
      await send('POST', '', { name: ' Forêt ', category: 'Essais', die: 10 })
    ).json();
    expect(table).toMatchObject({ name: 'Forêt', category: 'Essais', die: 10 });
    expect(table.entries).toHaveLength(10);
    expect(
      (await send('POST', '', { name: 'Forêt', category: 'Essais', die: 6 }))
        .status,
    ).toBe(409);
    expect((await send('POST', '', { name: 'X', die: 7 })).status).toBe(400);
    expect((await send('POST', '', { name: ' ', die: 6 })).status).toBe(400);
    const butin = await (
      await send('POST', '', { name: 'Butin', die: 4 })
    ).json();
    expect(butin.category).toBe('');

    // Des plages, une à une ou d'un coup, avec un lien.
    const entries = [
      { last: 2, text: 'Rien', targetId: null },
      { last: 4, text: 'Un loup', targetId: null },
      { last: 9, text: '', targetId: butin.id },
      { last: 10, text: 'Relancer', targetId: table.id },
    ];
    const patched = await send('PATCH', `/${table.id}`, { entries });
    expect(patched.status).toBe(200);
    expect((await patched.json()).entries).toEqual(entries);
    for (const bad of [
      [],
      entries.slice(0, 3),
      [entries[1], entries[0], entries[3]],
      [{ last: 10, text: '', targetId: 'partie' }],
      'texte',
    ]) {
      expect(
        (await send('PATCH', `/${table.id}`, { entries: bad })).status,
      ).toBe(400);
    }
    // Un dé plus petit ne coupe pas les entrées en douce.
    expect((await send('PATCH', `/${table.id}`, { die: 6 })).status).toBe(400);
    const list = await (await send('GET')).json();
    expect(list.find((t: { id: string }) => t.id === table.id).entries).toEqual(
      entries,
    );

    // Une table où une autre envoie reste ; un lien vers soi ne retient rien.
    const kept = await send('DELETE', `/${butin.id}`);
    expect(kept.status).toBe(409);
    expect((await kept.json()).error).toContain('Forêt');
    expect((await send('DELETE', `/${table.id}`)).status).toBe(200);
    expect((await send('DELETE', `/${butin.id}`)).status).toBe(200);
    expect((await send('DELETE', `/${butin.id}`)).status).toBe(404);
  });

  it('pseudo : le sien seulement, visible sur ses fiches', async () => {
    const { id } = await sheetOf(JOUEUSE);
    const rename = (body: unknown, as?: string) =>
      call('/api/me', { as, method: 'PATCH', body });
    try {
      expect((await rename({ name: 'Intruse' })).status).toBe(401);

      // L'id et le rôle envoyés en plus sont ignorés.
      const res = await rename(
        { name: '  Dame   Brume ', id: JOUEUR, role: 'ADMIN' },
        JOUEUSE,
      );
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ name: 'Dame Brume' });
      expect(
        await prisma.user.findUniqueOrThrow({
          where: { id: JOUEUSE },
          select: { name: true, role: true },
        }),
      ).toEqual({ name: 'Dame Brume', role: 'USER' });
      const sheet = await call(`/api/sheets/${id}`, { as: JOUEUR });
      expect((await sheet.json()).user.name).toBe('Dame Brume');

      for (const name of ['   ', null, 12, undefined, 'x'.repeat(41)]) {
        expect((await rename({ name }, JOUEUSE)).status).toBe(400);
      }
      const session = await call('/api/auth/session', { as: JOUEUSE });
      expect((await session.json()).user.name).toBe('Dame Brume');
    } finally {
      await prisma.user.update({
        where: { id: JOUEUSE },
        data: { name: 'Joueuse de test' },
      });
    }
  });

  it('réglages : fusionnés et relus', async () => {
    const patched = await call('/api/me/preferences', {
      as: JOUEUSE,
      method: 'PATCH',
      body: { theme: 'light' },
    });
    expect((await patched.json()).theme).toBe('light');
    const read = await (
      await call('/api/me/preferences', { as: JOUEUSE })
    ).json();
    expect(read.theme).toBe('light');
  });
});

describe('pages', () => {
  /** Les données injectées dans index.html. */
  const pageData = async (res: Response) => {
    const html = await res.text();
    const match = html.match(
      /<script id="oniria-data" type="application\/json">(.*?)<\/script><\/head>/,
    );
    expect(match).not.toBeNull();
    return JSON.parse(match?.[1] ?? 'null');
  };

  it('accueil sans session : pas de fiches, pas de session', async () => {
    const res = await call('/');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toMatch(/text\/html/);
    expect(await pageData(res)).toEqual({
      session: null,
      fallback: {},
      testLogin: false,
    });
  });

  it('accueil connecté : la session et la liste des fiches', async () => {
    const data = await pageData(await call('/', { as: JOUEUSE }));
    expect(data.session.user.id).toBe(JOUEUSE);
    expect(data.fallback['/api/sheets'].own.length).toBeGreaterThan(0);
  });

  it('fiche : redirige vers l’accueil sans session, 404 si introuvable', async () => {
    const { id } = await sheetOf(JOUEUSE);
    const anonymous = await call(`/sheet/${id}`);
    expect(anonymous.status).toBe(307);
    expect(anonymous.headers.get('Location')).toBe('/');

    const data = await pageData(await call(`/sheet/${id}`, { as: JOUEUR }));
    expect(data.fallback[`/api/sheets/${id}`].id).toBe(id);
    // Les tables (et les noms des fiches cachées) ne vont qu'au MJ.
    expect(data.fallback['/api/teams']).toBeUndefined();
    expect(data.fallback['/api/random-tables']).toBeUndefined();
    const mj = await pageData(await call(`/sheet/${id}`, { as: MJ }));
    expect(
      mj.fallback['/api/teams'][0].members.map((m: { id: string }) => m.id),
    ).toContain(id);
    expect(mj.fallback['/api/random-tables'].length).toBeGreaterThan(0);

    const missing = await call('/sheet/inconnue', { as: JOUEUR });
    expect(missing.status).toBe(404);
    expect((await pageData(missing)).notFound).toBe(true);
  });

  it('pages du MJ : redirection pour un joueur, données pour le MJ', async () => {
    for (const path of ['/team', '/whitelist', '/catalogue', '/team/x']) {
      const res = await call(path, { as: JOUEUR });
      expect(res.status, path).toBe(307);
    }
    const team = await pageData(await call('/team', { as: MJ }));
    expect(Array.isArray(team.fallback['/api/teams'])).toBe(true);
    const whitelist = await pageData(await call('/whitelist', { as: MJ }));
    expect(Array.isArray(whitelist.fallback['/api/whitelist'])).toBe(true);
    const catalogue = await pageData(await call('/catalogue', { as: MJ }));
    expect(catalogue.fallback['/api/catalog'].equipmentModels).toBeDefined();
  });

  it('chemin inconnu : 404 avec la session', async () => {
    const res = await call('/nulle-part', { as: JOUEUSE });
    expect(res.status).toBe(404);
    const data = await pageData(res);
    expect(data).toMatchObject({
      notFound: true,
      session: { user: { id: JOUEUSE } },
    });
  });

  it('/api/page-data : mêmes données et mêmes gardes, pour la navigation', async () => {
    const page = async (path: string, as?: string) => {
      const res = await call(
        `/api/page-data?path=${encodeURIComponent(path)}`,
        { as },
      );
      expect(res.status, path).toBe(200);
      expect(res.headers.get('Cache-Control')).toMatch(/no-store/);
      return res.json();
    };
    const { id } = await sheetOf(JOUEUSE);
    expect(await page(`/sheet/${id}`)).toEqual({ redirect: '/' });
    expect(await page('/team', JOUEUR)).toEqual({ redirect: '/' });
    const sheet = await page(`/sheet/${id}`, JOUEUR);
    expect(sheet.session.user.id).toBe(JOUEUR);
    expect(sheet.fallback[`/api/sheets/${id}`].id).toBe(id);
    expect(await page('/sheet/inconnue', JOUEUR)).toMatchObject({
      notFound: true,
    });
    expect(await page('/nulle-part')).toMatchObject({ notFound: true });
  });

  it('les données ne peuvent pas fermer la balise <script>', async () => {
    const { injectPageData } = await import('./feature/pages/pages');
    const html = injectPageData(INDEX_HTML, {
      session: null,
      fallback: { x: '</script><script>alert(1)</script>' },
      testLogin: false,
    });
    expect(html).not.toContain('</script><script>alert(1)');
  });
});
