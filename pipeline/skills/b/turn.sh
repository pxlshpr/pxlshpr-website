#!/bin/bash
# turn.sh <queue> <command…>    Run a command when it is your turn.
# One at a time per queue, first come first served, across every chat on this machine.
# A turn held by a process that has died is passed on, so nothing waits for ever.
set -u
q="$HOME/.claude/turns/${1:?usage: turn.sh <queue> <command…>}"; shift
mkdir -p "$q"; me="$(date +%s)-$$"; echo $$ > "$q/$me"; held="$q/.held"; said=""
free() { rm -f "${held:?}/pid"; rmdir "${held:?}" 2>/dev/null; }
leave() { [ "$(cat "$held/pid" 2>/dev/null)" = $$ ] && free; rm -f "${q:?}/${me:?}"; }
trap leave EXIT; trap 'exit 130' INT TERM HUP
alive() { [ -n "$1" ] && kill -0 "$1" 2>/dev/null; }
while :; do
  first=$(ls "$q" | sort -n | head -1)
  if [ "$first" = "$me" ]; then
    if mkdir "$held" 2>/dev/null; then echo $$ > "$held/pid"; break; fi
    who=$(cat "$held/pid" 2>/dev/null)
    if [ -n "$who" ]; then alive "$who" || { free; continue; }
    elif [ -n "$(find "$held" -maxdepth 0 -mmin +1 2>/dev/null)" ]; then free; continue; fi
  elif [ -n "$first" ]; then
    alive "$(cat "$q/$first" 2>/dev/null)" || { rm -f "${q:?}/${first:?}"; continue; }
  else echo $$ > "$q/$me"; continue; fi
  n=$(ls "$q" | sort -n | grep -n "^$me\$" | cut -d: -f1); n=${n:-1}
  [ "$n" = "$said" ] || { echo "waiting my turn: $([ "$n" -le 1 ] && echo next || echo "$((n - 1)) ahead")"; said=$n; }
  sleep "${TURN_POLL:-3}"
done
"$@"
