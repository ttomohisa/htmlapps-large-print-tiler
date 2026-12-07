#!/usr/bin/env bash
set -euo pipefail

die() { printf '%s\n' "$*" >&2; exit 1; }

[[ ${GITHUB_EVENT_NAME:-} == push && ${GITHUB_REF:-} == refs/heads/main &&
   ${GITHUB_REPOSITORY:-} == ttomohisa/htmlapps-large-print-tiler ]] || die 'Release requires a push to this repository main.'
[[ ${GITHUB_SHA:-} =~ ^[0-9a-f]{40}$ && ${TAG:-} =~ ^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]] || die 'Invalid commit or version.'
[[ "$(git rev-parse HEAD)" == "$GITHUB_SHA" ]] || die 'Checkout differs from the release commit.'

dir=${1:?Missing release assets directory}
stem="htmlapps-large-print-tiler-$TAG"
assets=("$stem.html" "$stem.self-extract.html" "$stem.zip" 'SHA256SUMS.txt')
for name in "${assets[@]}"; do [[ -s "$dir/$name" ]] || die "Missing file: $name"; done
(cd "$dir" && sha256sum --check --strict SHA256SUMS.txt)

repository="$GITHUB_REPOSITORY"
marker="<!-- automated-release: $GITHUB_SHA -->"
releases() {
  gh api --paginate "repos/$repository/releases?per_page=100" --jq ".[] | select(.tag_name == \"$TAG\") | {draft, body}"
}
record=$(releases)
if [[ -n "$record" ]] && jq -e 'select(.draft == false)' >/dev/null <<< "$record"; then
  printf 'Release %s already exists; no changes made.\n' "$TAG"
  exit 0
fi
if [[ -n "$record" ]]; then
  jq -e -s --arg marker "$marker" '
    length == 1 and .[0].draft == true
    and ((.[0].body // "") | contains($marker))
  ' >/dev/null <<< "$record" || die 'Existing draft is not associated with this exact automation run; refusing to change it.'
fi

# Read the public remote without credentials. -d peels annotated tags; a
# different or unresolvable tag must never be forced over.
refs=$(git ls-remote "https://github.com/$repository.git" "refs/tags/$TAG" "refs/tags/$TAG^{}")
if [[ -n "$refs" ]]; then
  target=$(awk -v ref="refs/tags/$TAG" '$2 == ref { base=$1 } $2 == ref "^{}" { peeled=$1 } END { print (peeled ? peeled : base) }' <<< "$refs")
  [[ "$target" == "$GITHUB_SHA" ]] || die "Tag $TAG already points to a different commit."
else
  gh api -X POST "repos/$repository/git/refs" -f "ref=refs/tags/$TAG" -f "sha=$GITHUB_SHA" --silent
fi

# Keep the Release hidden until the four attachments are present. Resume only
# a draft that earlier execution marked with the same exact commit.
if [[ -z "$record" ]]; then
  notes=$(mktemp)
  trap 'rm -f "$notes"' EXIT
  {
    awk -v version="${TAG#v}" '
      /^## / {
        if (selected) exit
        selected = ($2 == "[" version "]" || $2 == version)
        next
      }
      selected { print }
    ' CHANGELOG.md
    printf '\n%s\n' "$marker"
  } > "$notes"
  gh release create "$TAG" --repo "$repository" --verify-tag --target "$GITHUB_SHA" --draft --title "Large Print Tiler $TAG" --notes-file "$notes"
fi

paths=()
for name in "${assets[@]}"; do paths+=("$dir/$name"); done
gh release upload "$TAG" "${paths[@]}" --repo "$repository" --clobber
remote_names=$(gh release view "$TAG" --repo "$repository" --json assets --jq '.assets[].name' | sort)
expected_names=$(printf '%s\n' "${assets[@]}" | sort)
[[ "$remote_names" == "$expected_names" ]] || die 'Remote draft does not have the four expected assets.'
gh release edit "$TAG" --repo "$repository" --draft=false
published=$(gh api "repos/$repository/releases/tags/$TAG" --jq '.draft')
[[ "$published" == false ]] || die 'Release did not become public.'
