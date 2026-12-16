#!/bin/bash
# Run over stdin by deploy.mjs. All remote operations are scoped to BMX.
set -Eeuo pipefail
umask 027
base=/srv/apps/bmx
ctl() { sudo -n /usr/local/sbin/app-ctl "$1" bmx </dev/null; }
free_port() {
  local listeners
  listeners=$(ss -Htln 'sport = :4300')
  test -z "$listeners" || { echo 'Port 4300 is in use' >&2; exit 1; }
}
check_idle() {
  if [[ -L "$base/current" ]]; then
    local last
    last=$(ctl logs | awk 'NF>=2 && $(NF-1)=="BMX_OPEN" && $NF~/^[0-9]+$/{last=$NF} END{printf "%.0f",last+0}')
    if (( $(date +%s) - last < 900 )); then
      echo 'Recent BMX page load. Wait until the race is idle.' >&2
      exit 1
    fi
  else
    test ! -e "$base/current"
    free_port
  fi
}
test "$(id -un)" = deploy
test ! -L "$base"
if [[ "$1" = prepare && ! -e "$base" ]]; then
  free_port
  mkdir -m 2750 "$base" "$base/releases" "$base/shared"
  printf 'PORT=4300\n' > "$base/shared/.env"
  chgrp apprun "$base" "$base/releases" "$base/shared" "$base/shared/.env"
  chmod 2750 "$base" "$base/releases" "$base/shared"
  chmod 640 "$base/shared/.env"
fi
for dir in "$base" "$base/releases" "$base/shared"; do
  test -d "$dir" && test ! -L "$dir" || exit 1
done
test ! -L "$base/shared/.env"
test "$(cat "$base/shared/.env")" = PORT=4300
exec 9<"$base"
flock -n 9
if [[ "$1" = prepare ]]; then
  check_idle
  v=$(date +%Y%m%d-%H%M%S)
  mkdir -m 2750 "$base/releases/$v"
  echo "$v"
  exit 0
fi
[[ "$1" = activate && "$2" =~ ^[0-9]{8}-[0-9]{6}$ && "$3" =~ ^[a-f0-9]{40}$ && $# = 7 ]]
target="$base/releases/$2"
revision=$3
test ! -L "$target"
cd "$target"
test -f release.tgz && test ! -L release.tgz || exit 1
tar --no-same-owner --no-same-permissions -xzf release.tgz index.html REVISION server.mjs start.sh
printf '%s  %s\n' "$4" index.html "$5" REVISION "$6" server.mjs "$7" start.sh | sha256sum -c -
test "$(cat REVISION)" = "$revision"
rm -- release.tgz
chgrp apprun . index.html REVISION server.mjs start.sh
chmod 2750 .
chmod 640 index.html REVISION server.mjs
chmod 750 start.sh
/usr/bin/node --check server.mjs
/bin/sh -n start.sh

before=''
if [[ -L "$base/current" ]]; then
  before=$(readlink -f "$base/current")
  [[ "$before" =~ ^/srv/apps/bmx/releases/[0-9]{8}-[0-9]{6}$ ]]
  test -f "$before/REVISION"
fi
check_idle
switch_to() {
  ln -s "$1" "$base/.next-$2"
  mv -Tf "$base/.next-$2" "$base/current"
}
get() {
  curl --noproxy '*' --max-time 5 -sS -A bmx-release-check "$@"
}
url=http://127.0.0.1:4300
verify_page() {
  local hash
  hash=$(get -f --compressed --retry 10 --retry-connrefused --retry-delay 1 "$1" | sha256sum)
  test "${hash%% *}" = "$2"
}
rollback() {
  trap - ERR HUP INT TERM
  set +e
  echo 'BMX health check failed' >&2
  ctl logs 2>&1 | tail -n 12 >&2
  if [[ -n "$before" ]]; then
    switch_to "$before" rollback && ctl restart &&
      get -f --retry 10 --retry-connrefused --retry-delay 1 "$url/demo/bmx/" -o /dev/null &&
      echo "Restored $before" >&2 || echo 'Check BMX rollback' >&2
  else
    ctl stop
    ctl disable
    if [[ "$(readlink "$base/current")" = "$target" ]]; then rm -- "$base/current"; fi
    echo 'First installation failed. No previous BMX release.' >&2
  fi
  exit 1
}
switch_to "$target" "$2"
trap rollback ERR HUP INT TERM
if [[ -z "$before" ]]; then ctl enable; fi
ctl restart
verify_page "$url/" "$4"
verify_page "$url/demo/bmx/" "$4"
test "$(get -o /dev/null -w '%{http_code}' "$url/demo/bmx")" = 301
test "$(get -o /dev/null -w '%{http_code}' "$url/demo/bmx/.env")" = 404
get -fI "$url/demo/bmx/" | tr -d '\r' | grep -Fxi "X-BMX-Revision: $revision"
read -r client client_port lan ssh_port <<< "$SSH_CONNECTION"
[[ "$lan" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]
verify_page "http://$lan:4300/demo/bmx/" "$4"
trap - ERR HUP INT TERM
echo "BMX $revision release $2 on port 4300. Verified loopback, LAN, redirect, revision, HTML and private file isolation."
if [[ -n "$before" ]]; then echo "Previous $before $(cat "$before/REVISION")"; else echo 'First BMX release'; fi
find "$base/releases" -mindepth 1 -maxdepth 1 -type d | wc -l | xargs echo 'Releases kept:'
