/**
 * Supprime les aperçus Vercel devenus inutiles : ceux d'une branche disparue,
 * et tous sauf le dernier d'une branche vivante. Ne touche jamais à un
 * déploiement de production.
 *
 * Lancé par .github/workflows/preview-cleanup.yml. `DRY_RUN=1` ne fait que
 * lister.
 */
const {
  VERCEL_TOKEN,
  VERCEL_PROJECT_ID,
  VERCEL_TEAM_ID,
  GITHUB_TOKEN,
  GITHUB_REPOSITORY,
  DRY_RUN,
} = process.env;

if (!VERCEL_TOKEN || !VERCEL_PROJECT_ID || !VERCEL_TEAM_ID) {
  console.log(
    '::warning::VERCEL_TOKEN secret, VERCEL_PROJECT_ID or VERCEL_TEAM_ID variable missing: nothing cleaned.',
  );
  process.exit(0);
}

async function call(url, token, method = 'GET') {
  const res = await fetch(url, {
    method,
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok)
    throw new Error(
      `${method} ${new URL(url).pathname}: ${res.status} ${await res.text()}`,
    );
  return res.json();
}

async function liveBranches() {
  const names = new Set();
  for (let page = 1; ; page++) {
    const batch = await call(
      `https://api.github.com/repos/${GITHUB_REPOSITORY}/branches?per_page=100&page=${page}`,
      GITHUB_TOKEN,
    );
    for (const { name } of batch) names.add(name);
    if (batch.length < 100) return names;
  }
}

async function deployments() {
  const all = [];
  let until;
  do {
    const query = new URLSearchParams({
      projectId: VERCEL_PROJECT_ID,
      teamId: VERCEL_TEAM_ID,
      limit: '100',
      ...(until ? { until: String(until) } : {}),
    });
    const page = await call(
      `https://api.vercel.com/v6/deployments?${query}`,
      VERCEL_TOKEN,
    );
    all.push(...page.deployments);
    until = page.pagination?.next;
  } while (until);
  return all;
}

const branches = await liveBranches();
// Un dépôt a toujours une branche : une liste vide est une erreur, et
// supprimerait tous les aperçus.
if (branches.size === 0) throw new Error('GitHub listed no branch');

const kept = new Set();
const obsolete = [];
for (const deployment of (await deployments()).sort(
  (a, b) => b.created - a.created,
)) {
  const branch = deployment.meta?.githubCommitRef;
  // `target` est nul sur un aperçu. Sans branche, il a été envoyé à la main :
  // on le garde.
  if (deployment.target || !branch) continue;
  if (branches.has(branch) && !kept.has(branch)) kept.add(branch);
  else obsolete.push({ id: deployment.uid, branch });
}

console.log(`${kept.size} preview(s) kept, ${obsolete.length} to delete`);
for (const { id, branch } of obsolete) {
  if (DRY_RUN !== '1')
    await call(
      `https://api.vercel.com/v13/deployments/${id}?teamId=${VERCEL_TEAM_ID}`,
      VERCEL_TOKEN,
      'DELETE',
    );
  console.log(
    `${DRY_RUN === '1' ? 'would delete' : 'deleted'} ${id} (${branch})`,
  );
}
