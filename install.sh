#!/bin/sh
# macOS and Linux: copies the app into your home folder and adds it to your apps. No administrator rights needed.
# If this computer has no suitable Node.js, a private copy goes into the app's own folder (--own-node forces that).
set -eu
here=$(cd "$(dirname "$0")" && pwd)
case "${LC_ALL:-${LC_MESSAGES:-${LANG:-}}}" in tr*) tr=1;; *) tr=;; esac
if [ "$(uname)" = Darwin ]; then case "$(defaults read -g AppleLocale 2>/dev/null || true)" in tr*) tr=1;; esac; fi
say() { if [ -n "$tr" ]; then echo "$1"; else echo "$2"; fi; }
ver=24.19.0
case "$(uname)" in
  Darwin) os=darwin; app="$HOME/Library/Application Support/OturumYoneticisi/app";;
  Linux) os=linux; app="${XDG_DATA_HOME:-$HOME/.local/share}/oturum-yoneticisi";;
  *) say 'Bu betik macOS ve Linux icindir. Windows icin install.cmd kullan.' 'This script is for macOS and Linux. On Windows use install.cmd.'; exit 1;;
esac
mkdir -p "$app"

fits() { [ -x "$1" ] && "$1" -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>20||(a===20&&b>=11)?0:1)' 2>/dev/null; }
node=
if [ "${1:-}" != --own-node ]; then
  for n in "$(command -v node 2>/dev/null || true)" /opt/homebrew/bin/node /usr/local/bin/node /usr/bin/node; do
    if [ -n "$n" ] && fits "$n"; then node=$n; break; fi
  done
fi
if [ -z "$node" ]; then
  case "$(uname -m)" in arm64|aarch64) arch=arm64;; x86_64|amd64) arch=x64;; *) say "Desteklenmeyen islemci: $(uname -m)" "Unsupported processor: $(uname -m)"; exit 1;; esac
  case $os-$arch in
    darwin-arm64) sha=8294b7aa9b03997481c06babf1e8b270c859358f27da57a11509afe537ac381d;;
    darwin-x64) sha=d1b5e999db158c62fe8f7267a4476b035d8bd93b1a605bac24a3f0dd166e3316;;
    linux-arm64) sha=d28c8a5bf0a808f0ed434a1dce8c54ae98f0371c0bd86ac58abc613f73e6643f;;
    linux-x64) sha=f625d97cd707df4ff96254916fbc5ff014f09c09effe5a1e0ca8f6d41a8789d4;;
  esac
  node="$app/node-$ver/node"
  if ! fits "$node"; then
    say 'Node.js bulunamadi. Yalniz bu uygulama icin indiriliyor...' 'Node.js was not found. Downloading it for this app only...'
    name=node-v$ver-$os-$arch; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
    if command -v curl >/dev/null; then curl -fsSL "https://nodejs.org/dist/v$ver/$name.tar.gz" -o "$tmp/n.tgz"; else wget -qO "$tmp/n.tgz" "https://nodejs.org/dist/v$ver/$name.tar.gz"; fi
    if command -v sha256sum >/dev/null; then got=$(sha256sum "$tmp/n.tgz"); else got=$(shasum -a 256 "$tmp/n.tgz"); fi
    if [ "${got%% *}" != "$sha" ]; then say 'Indirilen Node.js dosyasi dogrulanamadi.' 'The downloaded Node.js file failed its check.'; exit 1; fi
    tar -xzf "$tmp/n.tgz" -C "$tmp" "$name/bin/node" "$name/LICENSE"
    mkdir -p "$app/node-$ver"; mv "$tmp/$name/bin/node" "$tmp/$name/LICENSE" "$app/node-$ver/"
    fits "$node" || { say 'Indirilen Node.js bu sistemde calismiyor.' 'The downloaded Node.js does not run on this system.'; exit 1; }
  fi
fi
command -v claude >/dev/null 2>&1 || [ -x "$HOME/.local/bin/claude" ] || say 'Not: Claude Code bulunamadi. Uygulama acilir ama sohbet icin Claude Code gerekir.' 'Note: Claude Code was not found. The app opens, but chatting needs Claude Code.'

for d in src public assets; do rm -rf "${app:?}/$d"; cp -R "$here/$d" "$app/$d"; done
cp "$here/package.json" "$here/LICENSE" "$app/"
if [ -n "$tr" ]; then title='Oturum Yöneticisi'; else title='Session Manager'; fi
# The icon that was chosen in the app's settings.
if [ "$os" = darwin ]; then data="$HOME/Library/Application Support/OturumYoneticisi"; else data="${XDG_CONFIG_HOME:-$HOME/.config}/oturum-yoneticisi"; fi
pic="$app/public/icon.png"; for f in "${OY_DATA:-$data}"/icon-*.png; do if [ -f "$f" ]; then pic=$f; fi; done
q() { printf "'%s'" "$(printf %s "$1" | sed "s/'/'\\\\''/g")"; }

if [ "$os" = darwin ]; then
  b="$HOME/Applications/$title.app"; mkdir -p "$b/Contents/MacOS" "$b/Contents/Resources"
  printf '#!/bin/sh\nexec %s %s\n' "$(q "$node")" "$(q "$app/src/server.mjs")" > "$b/Contents/MacOS/run"; chmod 755 "$b/Contents/MacOS/run"
  sips -s format icns "$pic" --out "$b/Contents/Resources/icon.icns" >/dev/null 2>&1 || true
  cat > "$b/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>CFBundleName</key><string>$title</string><key>CFBundleIdentifier</key><string>local.oturum-yoneticisi</string><key>CFBundleExecutable</key><string>run</string><key>CFBundleIconFile</key><string>icon</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>1.6.0</string><key>LSUIElement</key><true/></dict></plist>
P
  if [ -d "$HOME/Desktop" ] && [ ! -e "$HOME/Desktop/$title" ]; then ln -s "$b" "$HOME/Desktop/$title" 2>/dev/null || true; fi
else
  d="${XDG_DATA_HOME:-$HOME/.local/share}/applications"; mkdir -p "$d"; f="$d/oturum-yoneticisi.desktop"
  e() { printf %s "$1" | sed 's/[\\"`$]/\\&/g; s/%/%%/g'; }
  printf '[Desktop Entry]\nType=Application\nName=%s\nComment=Session Manager for Claude Code\nExec="%s" "%s"\nIcon=%s\nTerminal=false\nCategories=Development;\n' "$title" "$(e "$node")" "$(e "$app/src/server.mjs")" "$pic" > "$f"; chmod 755 "$f"
  desk=$(xdg-user-dir DESKTOP 2>/dev/null || echo "$HOME/Desktop")
  if [ -d "$desk" ] && [ "$desk" != "$HOME" ]; then cp "$f" "$desk/"; gio set "$desk/oturum-yoneticisi.desktop" metadata::trusted true 2>/dev/null || true; fi
fi
say "Kuruldu. \"$title\" uygulamalarinda ve masaustunde." "Installed. Open \"$title\" from your apps or your desktop."
