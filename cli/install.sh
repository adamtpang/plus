#!/bin/sh
# Installer for plus, an unofficial CLI for Surplus Intelligence.
#
#   curl -fsSL https://raw.githubusercontent.com/adamtpang/plus/main/cli/install.sh | sh
#
# It downloads one JavaScript file and a small launcher into ~/.local/bin.
# Needs Node 18 or newer. The idea of a one-line installer is borrowed from
# OpenRouter's ori; this script is written from scratch.
#
# Install somewhere else:
#   PLUS_INSTALL_DIR=/usr/local/bin curl -fsSL https://raw.githubusercontent.com/adamtpang/plus/main/cli/install.sh | sh

set -eu

NAME="plus"
BASE="${PLUS_BASE_URL:-https://raw.githubusercontent.com/adamtpang/plus/main/cli}"
DIR="${PLUS_INSTALL_DIR:-$HOME/.local/bin}"

if ! command -v node >/dev/null 2>&1; then
  echo "$NAME needs Node 18 or newer, and node was not found. Get it at https://nodejs.org" >&2
  exit 1
fi
MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$MAJOR" -lt 18 ]; then
  echo "$NAME needs Node 18 or newer; this machine has Node $MAJOR." >&2
  exit 1
fi

mkdir -p "$DIR"
curl -fsSL "$BASE/plus.mjs" -o "$DIR/$NAME.mjs"
curl -fsSL "$BASE/wallet.mjs" -o "$DIR/wallet.mjs"

# The launcher: a two-line script so the name works as a command.
printf '#!/bin/sh\nexec node "%s/%s.mjs" "$@"\n' "$DIR" "$NAME" > "$DIR/$NAME"
chmod +x "$DIR/$NAME"

echo "Installed $NAME to $DIR"

# Make sure a new terminal finds plus: add the folder to the PATH in the
# shell's own startup file, once. PLUS_NO_MODIFY_PATH=1 leaves files alone.
case ":$PATH:" in
  *":$DIR:"*) ;;
  *)
    if [ "$DIR" = "$HOME/.local/bin" ]; then SHOWN='$HOME/.local/bin'; else SHOWN="$DIR"; fi
    LINE="export PATH=\"$SHOWN:\$PATH\""
    case "${SHELL:-}" in
      */zsh) RC="$HOME/.zshrc" ;;
      */bash) RC="$HOME/.bashrc" ;;
      *) RC="$HOME/.profile" ;;
    esac
    if [ -n "${PLUS_NO_MODIFY_PATH:-}" ]; then
      echo "Add it to your PATH:  $LINE"
    elif ! grep -qsF "$LINE" "$RC"; then
      printf '\n# Added by the plus installer\n%s\n' "$LINE" >> "$RC"
      echo "Added it to your PATH in $RC"
    fi
    ;;
esac
echo "Next:  open a new terminal and type  $NAME"
