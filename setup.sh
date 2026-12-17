#!/bin/sh
# One-time setup for this kit. Safe to run again: a folder that already exists is never changed.
#   sh setup.sh                 light install, about 1 minute: the skills for the agents on this PC,
#                               the game's one package and its two quick tests
#   sh setup.sh --check         report what is installed; change nothing
#   sh setup.sh --game          only the game (npm install + quick tests)
#   sh setup.sh --skills [claude|copilot|auto]   only the skills (auto = every agent folder found on this PC)
#   sh setup.sh --video         the film tools, about 2 GB and 10-20 minutes: the libraries at the tested versions
#                               and the source of the MH film in ~/lemo-opuscar/films/mh-wafersort
#   sh setup.sh --all           the light install and --video
# Runs in Git Bash on Windows, and in any terminal on macOS / Linux.
set -e
KIT=$(cd "$(dirname "$0")" && pwd)
GAME="$KIT/examples/firecracker-yield"
FILM_SETUP="$KIT/skills/deck-film/scripts/setup.sh"
LEMO=${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar}

CHECK=0; DO_SKILLS=0; DO_GAME=0; DO_VIDEO=0; AGENT=auto
[ $# -gt 0 ] || { DO_SKILLS=1; DO_GAME=1; }
while [ $# -gt 0 ]; do
  case $1 in
    --check) CHECK=1 ;;
    --game) DO_GAME=1 ;;
    --video) DO_VIDEO=1 ;;
    --all) DO_SKILLS=1; DO_GAME=1; DO_VIDEO=1 ;;
    --skills) DO_SKILLS=1
      case ${2:-} in claude|copilot|auto) AGENT=$2; shift ;; esac ;;
    -h|--help) sed -n '2,11p' "$0"; exit 0 ;;
    *) echo "unknown option: $1 (try: sh setup.sh --help)"; exit 1 ;;
  esac
  shift
done

ok()   { echo "  ✓ $*"; }
warn() { echo "  ! $*"; }
note() { echo "  - $*"; }
die()  { echo "  ✗ $*"; exit 1; }

node_major() { node -v 2>/dev/null | sed 's/^v\([0-9]*\).*/\1/'; }

tools() {   # git and Node 22+ are needed by everything here; ffmpeg and uv only by the film tools
  echo "== tools"
  miss=0
  if command -v git >/dev/null 2>&1; then ok "git"; else note "git not found (only needed to make films, which fetch their tools with it)"; fi
  if command -v node >/dev/null 2>&1; then
    nv=$(node_major)
    if [ "${nv:-0}" -ge 22 ]; then ok "node v$nv"; else warn "Node $nv is too old: the game needs version 22 or newer"; miss=1; fi
  else warn "node not found"; miss=1; fi
  for t in ffmpeg uv; do
    if command -v "$t" >/dev/null 2>&1; then ok "$t"; else note "$t not found (only needed to make films: sh setup.sh --video)"; fi
  done
  if [ $miss = 1 ]; then
    case "$(uname -s)" in
      MINGW*|MSYS*|CYGWIN*) echo "    Windows: winget install -e --id Git.Git   and   winget install -e --id OpenJS.NodeJS.LTS   (then reopen Git Bash)" ;;
      *) echo "    macOS: brew install git node    Linux: your package manager" ;;
    esac
  fi
  return $miss
}

agent_dirs() {   # prints the skills folder of every agent this run should serve
  case $AGENT in
    claude) echo "$HOME/.claude/skills" ;;
    copilot) echo "$HOME/.copilot/skills" ;;
    auto) found=0
      if [ -d "$HOME/.claude" ]; then echo "$HOME/.claude/skills"; found=1; fi
      if [ -d "$HOME/.copilot" ]; then echo "$HOME/.copilot/skills"; found=1; fi
      [ $found = 1 ] || echo "$HOME/.copilot/skills" ;;
  esac
}

skills() {
  echo "== skills"
  agent_dirs | while IFS= read -r to; do
    for s in "$KIT"/skills/*/; do
      [ -f "$s/SKILL.md" ] || continue
      n=$(basename "$s")
      if [ -e "$to/$n" ]; then
        if [ $CHECK = 1 ]; then ok "$n is in $to"; else note "$n is already in $to; left as it is"; fi
      elif [ $CHECK = 1 ]; then warn "$n is not in $to yet: sh setup.sh --skills"
      else mkdir -p "$to"; cp -r "$s" "$to/$n"; ok "$n → $to/$n"; fi
    done
  done
  [ $CHECK = 1 ] || echo "    An agent lists newly copied skills only after it is restarted. Until then it can read them in $KIT/skills/."
}

game() {
  echo "== game (Firecracker Yield)"
  if [ -d "$GAME/node_modules/ws" ]; then ok "package installed"
  elif [ $CHECK = 1 ]; then warn "package not installed yet: sh setup.sh --game"; return 0
  else (cd "$GAME" && npm install --no-audit --no-fund >/dev/null 2>&1) || die "npm install failed in $GAME (run it there to see why)"; ok "package installed"; fi
  [ $CHECK = 0 ] || return 0
  r=$(cd "$GAME" && node tools/rules-test.mjs 2>&1 | tail -1)
  case $r in *"11/11 passed"*) ok "rules test: $r" ;; *) die "rules test: $r   (run: cd \"$GAME\" && node tools/rules-test.mjs)" ;; esac
  if (cd "$GAME" && node tools/predict-test.mjs 2>&1) | grep -q '^FAIL'; then
    die "steering test has a FAIL line   (run: cd \"$GAME\" && node tools/predict-test.mjs)"
  else ok "steering test: no FAIL line"; fi
  echo "    Play it on this PC:  cd \"$GAME\" && npm run dev   then open http://127.0.0.1:8787/yield-online.html"
}

video() {
  echo "== film tools"
  if [ $CHECK = 1 ]; then
    if [ -d "$LEMO/.git" ]; then sh "$FILM_SETUP" --check
    else note "not installed (fine unless you make or change a film): sh setup.sh --video"; fi
    return 0
  fi
  free=$(df -Pk "$HOME" 2>/dev/null | awk 'NR==2 {print int($4/1048576)}')
  if [ -n "$free" ] && [ "$free" -lt 4 ]; then die "only $free GB free on the disk of $HOME: the film tools need about 4 GB"; fi
  sh "$FILM_SETUP" --film
}

if [ $CHECK = 1 ]; then
  tools || true
  skills; game; video
  exit 0
fi
tools || die "install the missing tools above, then run this again"
[ $DO_SKILLS = 0 ] || skills
[ $DO_GAME = 0 ] || game
[ $DO_VIDEO = 0 ] || video
echo "Ready. Open your agent in $KIT and tell it your idea, or say: use the idea-to-build skill."
