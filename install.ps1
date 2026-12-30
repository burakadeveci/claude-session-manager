# Copies the app to %LOCALAPPDATA%\Programs and puts a shortcut on the desktop. No administrator rights needed.
param([switch]$NoPause)
$ErrorActionPreference = 'Stop'
$tr = (Get-UICulture).Name -like 'tr*'
function Say($t, $e) { if ($tr) { $t } else { $e } }
function Done($code) { if (-not $NoPause) { Read-Host (Say 'Kapatmak icin Enter' 'Press Enter to close') | Out-Null }; exit $code }
function Find-Node {
  $c = @(Get-Command node.exe -All -ErrorAction SilentlyContinue | ForEach-Object { $_.Source }) + "$env:ProgramFiles\nodejs\node.exe"
  foreach ($n in $c) {
    if ($n -and (Test-Path -LiteralPath $n)) {
      $v = [version]((& $n -p 'process.versions.node') -replace '[^0-9.].*$', '')
      if ($v -ge [version]'20.11.0') { return $n }
    }
  }
}
try {
  $node = Find-Node
  if (-not $node) {
    Say 'Node.js 20.11 veya ustu gerekli, bu bilgisayarda bulunamadi.' 'Node.js 20.11 or newer is needed and was not found on this computer.'
    if ($NoPause) { exit 1 }
    if ((Read-Host (Say 'winget ile simdi kurulsun mu? (e/h)' 'Install it now with winget? (y/n)')) -notmatch '^[eEyY]') { Say 'nodejs.org adresinden kurup tekrar calistir.' 'Install it from nodejs.org and run this again.'; Done 1 }
    winget install --id OpenJS.NodeJS.LTS -e --source winget
    $node = Find-Node
    if (-not $node) { throw (Say 'Node.js hala bulunamadi. Bilgisayari yeniden baslatip tekrar dene.' 'Node.js is still not found. Restart the computer and try again.') }
  }
  if (-not (Get-Command claude -ErrorAction SilentlyContinue) -and -not (Test-Path "$env:USERPROFILE\.local\bin\claude.exe")) {
    Say 'Not: Claude Code bulunamadi. Uygulama acilir ama sohbet icin Claude Code gerekir.' 'Note: Claude Code was not found. The app opens, but chatting needs Claude Code.'
  }
  $app = "$env:LOCALAPPDATA\Programs\OturumYoneticisi"
  foreach ($d in 'src', 'public', 'assets') {
    if (Test-Path -LiteralPath "$app\$d") { Remove-Item -LiteralPath "$app\$d" -Recurse -Force }
    New-Item -ItemType Directory -Force "$app\$d" | Out-Null
    Copy-Item "$PSScriptRoot\$d\*" "$app\$d" -Recurse -Force
  }
  Copy-Item "$PSScriptRoot\package.json", "$PSScriptRoot\LICENSE" $app -Force
  $name = if ($tr) { "Oturum Y$([char]0xF6)neticisi" } else { 'Session Manager' }
  $link = Join-Path ([Environment]::GetFolderPath('Desktop')) "$name.lnk"
  # WScript.Shell cannot save to every non-English path, so save to TEMP first and move.
  $tmp = Join-Path $env:TEMP 'oy-shortcut.lnk'
  $s = (New-Object -ComObject WScript.Shell).CreateShortcut($tmp)
  $s.TargetPath = "$env:SystemRoot\System32\conhost.exe"
  $s.Arguments = "--headless `"$node`" `"$app\src\server.mjs`""
  $s.WorkingDirectory = $app
  $s.IconLocation = "$app\assets\icon.ico"
  $s.Description = 'Session Manager for Claude Code'
  $s.Save()
  Move-Item -LiteralPath $tmp -Destination $link -Force
  Say "Kuruldu. Masaustundeki `"$name`" simgesine cift tikla." "Installed. Double-click `"$name`" on your desktop."
  Done 0
} catch { Say "Kurulamadi: $_" "Installation failed: $_"; Done 1 }
