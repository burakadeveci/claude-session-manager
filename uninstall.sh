#!/bin/sh
# Removes the app, its shortcuts and its settings. Your Claude Code sessions stay where they are.
# Closes the app and takes its timer out of the system's scheduler.
if [ "$(uname)" = Darwin ]; then app="$HOME/Library/Application Support/OturumYoneticisi/app"; else app="${XDG_DATA_HOME:-$HOME/.local/share}/oturum-yoneticisi"; fi
for n in "$app"/node-*/node "$(command -v node 2>/dev/null)" /opt/homebrew/bin/node /usr/local/bin/node /usr/bin/node; do
  if [ -x "$n" ] && [ -f "$app/src/plan.mjs" ]; then "$n" "$app/src/server.mjs" --quit >/dev/null 2>&1; break; fi
done
if [ "$(uname)" = Darwin ]; then
  for t in 'Oturum Yöneticisi' 'Session Manager'; do
    if grep -q local.oturum-yoneticisi "$HOME/Applications/$t.app/Contents/Info.plist" 2>/dev/null; then rm -rf "$HOME/Applications/$t.app"; [ -L "$HOME/Desktop/$t" ] && rm "$HOME/Desktop/$t"; fi
  done
  rm -rf "$HOME/Library/Application Support/OturumYoneticisi"
else
  desk=$(xdg-user-dir DESKTOP 2>/dev/null || echo "$HOME/Desktop")
  rm -f "${XDG_DATA_HOME:-$HOME/.local/share}/applications/oturum-yoneticisi.desktop" "$desk/oturum-yoneticisi.desktop"
  rm -rf "${XDG_DATA_HOME:-$HOME/.local/share}/oturum-yoneticisi" "${XDG_CONFIG_HOME:-$HOME/.config}/oturum-yoneticisi"
fi
case "${LANG:-}" in tr*) echo 'Kaldirildi. Claude Code oturumlarina dokunulmadi.';; *) echo 'Removed. Your Claude Code sessions were not touched.';; esac
