#!/bin/sh
# Installs the test edition of one or more Onto Audio plugins on a Mac:
#   curl -fsSL https://gunnitynes.github.io/onto-audio/install.sh | sh -s -- SPINDLE
# It puts the plugin in your own VST3 folder and needs no password. A plugin of the same name that is already
# there is not deleted: it is moved to  ~/Library/Application Support/Onto Audio/Replaced
set -eu
main() {
  base="${ONTO_BASE:-https://github.com/gunnitynes/onto-audio/releases/download/test-edition}"
  dest="${VST3_DIR:-$HOME/Library/Audio/Plug-Ins/VST3}"; keep="${ONTO_KEEP:-$HOME/Library/Application Support/Onto Audio/Replaced}"
  [ "$(uname)" = "Darwin" ] || { echo "These plugins are for macOS only."; exit 1; }
  [ $# -gt 0 ] || { echo "Which plugin? Copy the whole line from your order."; exit 1; }
  mkdir -p "$dest"; tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
  for name in "$@"; do
    case "$name" in SPINDLE|SPRINGBOARD|SWITCHBOARD|SEASICK) ;; *) echo "Not a plugin name: $name"; exit 1;; esac
    echo "Downloading $name ..."
    curl -fL --progress-bar -o "$tmp/p.zip" "$base/$name-macOS-VST3.zip" || { echo "Could not download $name."; exit 1; }
    rm -rf "$tmp/x"; mkdir "$tmp/x"; ditto -x -k "$tmp/p.zip" "$tmp/x"; found="$tmp/x/$name.vst3"
    [ -d "$found" ] && codesign --verify --deep "$found" 2>/dev/null || { echo "The download is damaged. Please try again."; exit 1; }
    xattr -dr com.apple.quarantine "$found" 2>/dev/null || true
    rm -rf "$dest/.$name.new"; ditto "$found" "$dest/.$name.new"      # the new copy is complete before the old one moves
    if [ -e "$dest/$name.vst3" ]; then mkdir -p "$keep"; old="$keep/$name $(date +%Y-%m-%d\ %H.%M.%S).vst3"; mv "$dest/$name.vst3" "$old"; echo "Your earlier copy is kept at: $old"; fi
    mv "$dest/.$name.new" "$dest/$name.vst3"; echo "Installed: $dest/$name.vst3"
  done
  echo "Done. Restart your music program, open the plugin and press Activate in browser."
}
main "$@"
