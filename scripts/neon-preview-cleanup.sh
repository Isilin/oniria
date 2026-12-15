#!/usr/bin/env bash
# Supprime les branches de base Neon que l'intégration Vercel crée pour les
# aperçus (`preview/<branche git>`) une fois leur branche Git supprimée.
# L'intégration ne les supprime jamais, et un projet plein fait échouer tout
# nouvel aperçu (« Resource provisioning failed »).
#
#   neon-preview-cleanup.sh <branche git>  supprime preview/<branche git>
#   neon-preview-cleanup.sh --sweep        supprime chaque branche preview/*
#                                          dont la branche Git n'existe plus
#
# Environnement : NEON_API_KEY, NEON_PROJECT_ID et, pour --sweep,
# GITHUB_REPOSITORY et un jeton pour `gh` (GH_TOKEN). DRY_RUN=1 : affiche
# seulement ce qui serait supprimé.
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
# Avec un argument : seulement les branches dont le nom le contient.
preview_branches() {
  local cursor='' previous='' page
  while :; do
    local args=(--get "$api/branches" --data-urlencode 'limit=100')
    if [ -n "${1:-}" ]; then args+=(--data-urlencode "search=$1"); fi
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

if [ "${1:-}" = '--sweep' ]; then
  live=$(gh api --paginate "repos/${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is not set}/branches" --jq '.[].name')
  preview_branches | while IFS=$'\t' read -r id name; do
    if grep -qxF -- "${name#preview/}" <<<"$live"; then
      echo "kept $name"
    else
      delete_branch "$id" "$name"
    fi
  done
  exit 0
fi

target="preview/${1:?usage: neon-preview-cleanup.sh <git branch> | --sweep}"
match=$(preview_branches "$target" | awk -F '\t' -v name="$target" '$2 == name')
if [ -z "$match" ]; then
  echo "no Neon branch named $target"
  exit 0
fi
IFS=$'\t' read -r id name <<<"$match"
delete_branch "$id" "$name"
