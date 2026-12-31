# Copies the app to %LOCALAPPDATA%\Programs and puts a shortcut on the desktop. No administrator rights needed.
# If this computer has no suitable Node.js, a private copy goes into the app's own folder (-OwnNode forces that).
param([switch]$NoPause, [switch]$OwnNode)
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
# Downloads the official Node.js, checks it against the known SHA-256, and unpacks it into the app's folder.
function Get-OwnNode($app) {
  $ver = '24.19.0'
  $arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'ARM64') { 'arm64' } else { 'x64' }
  $sha = @{ x64 = '57f71ab3652e797d84acddc79c81cc9ff1c6ddb2a1974cdb83f00fee9bff4c73'; arm64 = '8502f4a50b458d4cc38ed8f2001556c2cd239d464920f74017926ccb1e1c157f' }[$arch]
  $dir = "$app\node-$ver"; $exe = "$dir\node.exe"
  if (Test-Path -LiteralPath $exe) { return $exe }
  Write-Host (Say 'Node.js bulunamadi. Yalniz bu uygulama icin indiriliyor (37 MB)...' 'Node.js was not found. Downloading it for this app only (37 MB)...')
  $name = "node-v$ver-win-$arch"; $zip = Join-Path $env:TEMP "$name-$PID.zip"
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  (New-Object Net.WebClient).DownloadFile("https://nodejs.org/dist/v$ver/$name.zip", $zip)
  try {
    if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $sha) { throw (Say 'Indirilen Node.js dosyasi dogrulanamadi.' 'The downloaded Node.js file failed its check.') }
    # Only node.exe is needed, not npm.
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $z = [IO.Compression.ZipFile]::OpenRead($zip)
    try {
      New-Item -ItemType Directory -Force $dir | Out-Null
      foreach ($f in 'node.exe', 'LICENSE') { [IO.Compression.ZipFileExtensions]::ExtractToFile($z.GetEntry("$name/$f"), "$dir\$f", $true) }
    } finally { $z.Dispose() }
  } finally { Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue }
  return $exe
}
try {
  $app = "$env:LOCALAPPDATA\Programs\OturumYoneticisi"
  New-Item -ItemType Directory -Force $app | Out-Null
  $node = if ($OwnNode) { $null } else { Find-Node }
  if (-not $node) { $node = Get-OwnNode $app }
  if (-not (Get-Command claude -ErrorAction SilentlyContinue) -and -not (Test-Path "$env:USERPROFILE\.local\bin\claude.exe")) {
    Say 'Not: Claude Code bulunamadi. Uygulama acilir ama sohbet icin Claude Code gerekir.' 'Note: Claude Code was not found. The app opens, but chatting needs Claude Code.'
  }
  foreach ($d in 'src', 'public', 'assets') {
    if (Test-Path -LiteralPath "$app\$d") { Remove-Item -LiteralPath "$app\$d" -Recurse -Force }
    New-Item -ItemType Directory -Force "$app\$d" | Out-Null
    Copy-Item "$PSScriptRoot\$d\*" "$app\$d" -Recurse -Force
  }
  Copy-Item "$PSScriptRoot\package.json", "$PSScriptRoot\LICENSE" $app -Force
  $name = if ($tr) { "Oturum Y$([char]0xF6)neticisi" } else { 'Session Manager' }
  $desk = if ($env:OY_DESKTOP) { $env:OY_DESKTOP } else { [Environment]::GetFolderPath('Desktop') } # OY_DESKTOP: for the tests
  $link = Join-Path $desk "$name.lnk"
  # WScript.Shell cannot save to every non-English path, so save to TEMP first and move.
  $tmp = Join-Path $env:TEMP "oy-shortcut-$PID.lnk"
  $s = (New-Object -ComObject WScript.Shell).CreateShortcut($tmp)
  $s.TargetPath = "$env:SystemRoot\System32\conhost.exe"
  $s.Arguments = "--headless `"$node`" `"$app\src\server.mjs`""
  $s.WorkingDirectory = $app
  # The icon that was chosen in the app's settings.
  $data = if ($env:OY_DATA) { $env:OY_DATA } else { "$env:LOCALAPPDATA\OturumYoneticisi" }
  $own = if (Test-Path -LiteralPath $data) { Get-ChildItem -LiteralPath $data -Filter 'icon-*.ico' | Sort-Object LastWriteTime | Select-Object -Last 1 }
  $s.IconLocation = if ($own) { $own.FullName } else { "$app\assets\icon.ico" }
  $s.Description = 'Session Manager for Claude Code'
  $s.Save()
  Move-Item -LiteralPath $tmp -Destination $link -Force
  Say "Kuruldu. Masaustundeki `"$name`" simgesine cift tikla." "Installed. Double-click `"$name`" on your desktop."
  Done 0
} catch { Say "Kurulamadi: $_" "Installation failed: $_"; Done 1 }
