#!/bin/sh
set -eu
umask 077
: "${RESTIC_REPOSITORY:?configure a dedicated encrypted backup repository}"
: "${RESTIC_PASSWORD_FILE:?configure a protected password file}"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
docker compose -p gnam -f deploy/compose.yml exec -T app sh -ec '
  dir=$(mktemp -d)
  trap "rm -rf $dir" EXIT
  node scripts/snapshot.mjs data/diary.sqlite "$dir/snapshot" >&2
  cat "$dir/snapshot"
' > "$stage/diary.sqlite"
test -s "$stage/diary.sqlite"
restic backup --tag gnam --stdin --stdin-filename diary.sqlite < "$stage/diary.sqlite"
