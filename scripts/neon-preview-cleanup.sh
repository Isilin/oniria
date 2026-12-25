#!/usr/bin/env bash
# Supprime les branches de base Neon que l'intégration Vercel crée pour les
# aperçus (`preview/<branche git>`) une fois leur branche Git supprimée.
# L'intégration ne les supprime jamais, et un projet plein fait échouer tout
# nouvel aperçu (« Resource provisioning failed »).
#
#   neon-preview-cleanup.sh [<branche git supprimée>]
#
# Supprime chaque branche preview/* dont la branche Git n'existe plus. Celle
# donnée en argument compte comme supprimée même si GitHub la liste encore, ce
# qui peut arriver un instant après la suppression.
#
# Environnement : NEON_API_KEY, NEON_PROJECT_ID, GITHUB_REPOSITORY et un jeton
# pour `gh` (GH_TOKEN). DRY_RUN=1 : affiche seulement ce qui serait supprimé.
set -euo pipefail
# Un appel API raté dans $(...) doit arrêter le script, pas valoir « aucune branche ».
shopt -s inherit_errexit

api="https://console.neon.tech/api/v2/projects/${NEON_PROJECT_ID:?NEON_PROJECT_ID is not set}"

neon() {
  curl -fsS \
    -H "Authorization: Bearer ${NEON_API_KEY:?NEON_API_KEY is not set}" \
    -H 'Accept: application/json' \
    "$@"
}

# « <id>\t<nom> » des branches d'aperçu, jamais la branche par défaut ni une protégée.
preview_branches() {
  local cursor='' previous='' page
  while :; do
    local args=(--get "$api/branches" --data-urlencode 'limit=100')
    if [ -n "$cursor" ]; then args+=(--data-urlencode "cursor=$cursor"); fi
    page=$(neon "${args[@]}")
    jq -r '.branches[]
      | select((.name | startswith("preview/")) and (.default | not) and (.protected | not))
      | [.id, .name] | @tsv' <<<"$page"

    previous=$cursor
    cursor=$(jq -r '.pagination.next // empty' <<<"$page")
    if [ -z "$cursor" ] || [ "$cursor" = "$previous" ] ||
      [ "$(jq '.branches | length' <<<"$page")" -eq 0 ]; then
      break
    fi
  done
}

delete_branch() { # <id> <name>
  if [ "${DRY_RUN:-0}" = 1 ]; then
    echo "would delete $2"
    return
  fi
  neon -X DELETE "$api/branches/$1" >/dev/null
  echo "deleted $2"
}

deleted=${1:-}
# Les aperçus d'abord, les branches Git ensuite : une branche poussée entre les
# deux manque seulement à la liste des aperçus, sans passer pour supprimée.
previews=$(preview_branches)
if [ -z "$previews" ]; then
  echo "no preview branch"
  exit 0
fi

live=$(gh api --paginate "repos/${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is not set}/branches" --jq '.[].name')
# Un dépôt a toujours une branche : une liste vide est une erreur, et ferait
# sinon supprimer tous les aperçus.
if [ -z "$live" ]; then
  echo "GitHub listed no branch: nothing deleted." >&2
  exit 1
fi

while IFS=$'\t' read -r id name; do
  branch=${name#preview/}
  if [ "$branch" != "$deleted" ] && grep -qxF -- "$branch" <<<"$live"; then
    echo "kept $name"
  else
    delete_branch "$id" "$name"
  fi
done <<<"$previews"
